'use strict';
// Android implementation of window.cardash (the same API the Windows app gets from Electron).
// OBD logic (obd.js, connect.js, dtc.js, simulator.js, themes parsing) is shared with the desktop app.
const obd = require('../../src/obd');
const dtc = require('../../src/dtc');
const conn = require('../../src/connect');
const { SimTransport } = require('../../src/simulator');
const { EventEmitter } = require('events');
const { Capacitor, registerPlugin } = require('@capacitor/core');
const { BluetoothSerial } = require('@e-is/capacitor-bluetooth-serial');
const { Filesystem, Directory, Encoding } = require('@capacitor/filesystem');
const { Share } = require('@capacitor/share');

const VERSION = '0.1.12-android';
const L = { live: [], status: [], log: [], modprogress: [] };
const emit = (ch, d) => { for (const f of L[ch].slice()) { try { f(d); } catch (e) { /* ignore */ } } };
const sub = ch => cb => { L[ch].push(cb); return () => { L[ch] = L[ch].filter(x => x !== cb); }; };
const status = (state, extra = {}) => emit('status', { state, ...extra });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- classic Bluetooth (SPP) transport -------------------------------------------------------------------
class BtTransport extends EventEmitter {
  constructor(address) { super(); this.address = address; this.h = null; this.open_ = false; }
  async open() {
    try { await BluetoothSerial.connect({ address: this.address }); }
    catch (e) { try { await BluetoothSerial.connectInsecure({ address: this.address }); } catch (e2) { throw new Error(String((e2 && e2.message) || (e && e.message) || e2)); } }
    this.h = await BluetoothSerial.addListener('onRead', r => { if (r && r.value) this.emit('data', r.value); });
    await BluetoothSerial.startNotifications({ address: this.address, delimiter: '>' });
    this.open_ = true;
    this.watch = setInterval(async () => {
      try { const c = await BluetoothSerial.isConnected({ address: this.address }); if (!c.connected && this.open_) { this.open_ = false; this.emit('close'); } } catch (e) { /* ignore */ }
    }, 3000);
  }
  write(s) { BluetoothSerial.write({ address: this.address, value: s }).catch(e => this.emit('error', e)); }
  async close() {
    this.open_ = false; clearInterval(this.watch);
    try { await BluetoothSerial.stopNotifications({ address: this.address }); } catch (e) { /* ignore */ }
    try { if (this.h) await this.h.remove(); } catch (e) { /* ignore */ }
    try { await BluetoothSerial.disconnect({ address: this.address }); } catch (e) { /* ignore */ }
  }
}

const MediaKeys = registerPlugin('MediaKeys');
let devCache = [];
async function ensureBt() {
  // Android 12+ hides the adapter state until BLUETOOTH_CONNECT/SCAN are granted, so ask for them first.
  const m = /Android (\d+)/.exec(navigator.userAgent || ''), alias = (m ? +m[1] : 12) >= 12 ? 'bluetooth-31' : 'bluetooth';
  try { const s = await BluetoothSerial.checkPermissions(); if (s[alias] !== 'granted') await BluetoothSerial.requestPermissions({ permissions: [alias] }); } catch (e) { /* keep going, the plugin asks again */ }
  let st = await BluetoothSerial.isEnabled();
  if (!st.enabled) { try { st = await BluetoothSerial.enable(); } catch (e) { /* user declined */ } }
  if (!st.enabled) { try { await MediaKeys.enableBt(); } catch (e) { /* user declined */ } st = await BluetoothSerial.isEnabled(); }
  if (!st.enabled) throw new Error('البلوتوث مطفأ أو لم تُمنح صلاحية «الأجهزة القريبة». شغّل البلوتوث ثم اسمح للتطبيق من إعدادات التطبيق ← الأذونات ← الأجهزة القريبة.');
}
async function listPorts() {
  await ensureBt();
  const r = await BluetoothSerial.scan();
  devCache = (r.devices || []).map(d => ({ path: d.address, label: ((d.name || 'Bluetooth device') + ' (' + d.address + ') bluetooth') }));
  devCache.sort((a, b) => (/obd|elm|vgate|veepeak|konnwei|v-link|viecar/i.test(b.label) ? 1 : 0) - (/obd|elm|vgate|veepeak|konnwei|v-link|viecar/i.test(a.label) ? 1 : 0));
  return devCache;
}

// ---- state (port of main.js) -------------------------------------------------------------------------------
let transport = null, elm = null, running = false, scanning = false, livePids = [0x0C, 0x0D, 0x05, 0x11];
async function teardown() { running = false; const t = transport; transport = null; elm = null; if (t) { try { await t.close(); } catch (e) { /* ignore */ } } }

async function pollLoop(my) {
  const miss = {}; let cycle = 0, idle = 0;
  while (running && elm === my) {
    if (scanning) { await sleep(200); continue; }
    cycle++; let got = 0, asked = 0;
    for (const pid of livePids.slice()) {
      if (!running || elm !== my) return;
      if ((miss[pid] || 0) >= 3 && cycle % 15 !== 0) continue;
      asked++;
      try {
        const v = await my.readPid(pid);
        if (v !== null) { miss[pid] = 0; got++; emit('live', { pid, key: obd.PIDS[pid].key, value: v }); } else miss[pid] = (miss[pid] || 0) + 1;
      } catch (e) { if (++idle > 5) { status('lost', { message: String(e.message || e) }); running = false; return; } }
    }
    if (asked === 0) { await sleep(300); continue; }
    if (got) idle = 0; else if (++idle > 20) { status('lost', { message: 'No data from the car. Is the ignition on?' }); idle = 0; }
  }
}

// ---- imported themes: stored in localStorage (ZIP parsing happens in the page, shared validator) -------
const themes = require('./themes-web');

const api = {
  media: async key => { try { await MediaKeys.send({ key }); } catch (e) { /* no player */ } },
  ports: async () => { try { return await listPorts(); } catch (e) { emit('log', 'scan: ' + e.message); return []; } },
  pids: async () => Object.entries(obd.PIDS).map(([id, d]) => ({ id: +id, key: d.key, en: d.en, ar: d.ar, unit: d.unit, min: d.min, max: d.max })),
  describe: async (code, lang) => dtc.describe(code, lang),
  setLive: async list => { livePids = list.filter(p => obd.PIDS[p]); return livePids; },
  connect: async opts => {
    await teardown(); status('connecting');
    const log = l => emit('log', l);
    log('CarDash ' + VERSION);
    try {
      let r;
      if (opts.demo) {
        const t = new SimTransport(); await t.open();
        const e = new obd.Elm327(t, { log });
        r = { elm: e, transport: t, info: await e.init() }; r.elm.demo = true;
      } else {
        const make = p => new BtTransport(p);
        r = opts.port === 'auto' || !opts.port
          ? await conn.autoConnect({ list: listPorts, make, baud: opts.baud, log })
          : await conn.connectPort({ make, path: opts.port, baud: opts.baud, log });
      }
      transport = r.transport; elm = r.elm;
      transport.on('error', e => status('lost', { message: String(e.message || e) }));
      transport.on('close', () => { if (transport === r.transport) status('lost', { message: 'Connection closed' }); });
      r.info.demo = !!opts.demo;
      log('supported PIDs: ' + r.elm.supported.map(obd.hex2).join(' '));
      status(r.info.carConnected ? 'connected' : 'adapter-only', { info: r.info });
      running = true;
      if (r.info.carConnected) pollLoop(elm);
      return { ok: true, info: r.info };
    } catch (e) {
      await teardown();
      status('disconnected', { message: String(e.message || e) });
      return { ok: false, error: String(e.message || e), code: conn.classify(e) };
    }
  },
  disconnect: async () => { await teardown(); status('disconnected'); return true; },
  diagnose: async () => {
    if (!elm) return { ok: false, error: 'not connected' };
    const out = { ok: true, stored: [], pending: [], permanent: [], readiness: null, vin: null, voltage: null };
    try {
      out.stored = await elm.readDtcs(0x03);
      try { out.pending = await elm.readDtcs(0x07); } catch (e) { /* optional */ }
      try { out.permanent = await elm.readDtcs(0x0A); } catch (e) { /* optional */ }
      out.readiness = await elm.readiness(); out.vin = await elm.readVin();
      try { out.voltage = await elm.readVoltage(); } catch (e) { /* optional */ }
    } catch (e) { return { ok: false, error: String(e.message || e) }; }
    return out;
  },
  clearDtcs: async () => { if (!elm) return { ok: false, error: 'not connected' }; try { return { ok: await elm.clearDtcs() }; } catch (e) { return { ok: false, error: String(e.message || e) }; } },
  scanAll: async () => {
    if (!elm) return { ok: false, error: 'not connected' };
    scanning = true;
    try {
      const supported = elm.supported.slice(); const bm = new Set([0x00, 0x20, 0x40, 0x60, 0x80, 0xA0, 0xC0]); const rows = [];
      for (const pid of supported.filter(p => !bm.has(p))) {
        const def = obd.PIDS[pid]; const row = { pid, hex: obd.hex2(pid), known: !!def };
        if (def) { row.en = def.en; row.ar = def.ar; row.unit = def.unit; }
        try { const b = await elm.readRaw(pid); row.raw = b ? b.map(obd.hex2).join(' ') : null; if (def && b && b.length >= (def.len || 1)) row.value = def.f(b); }
        catch (e) { row.error = String(e.message || e); }
        rows.push(row);
      }
      let vin = null; try { vin = await elm.readVin(); } catch (e) { /* optional */ }
      return { ok: true, supported, rows, vin };
    } finally { scanning = false; }
  },
  scanModules: async () => {
    if (!elm) return { ok: false, error: 'not connected' };
    scanning = true;
    try { return { ok: true, modules: await elm.scanModules(pr => emit('modprogress', pr)) }; }
    catch (e) { return { ok: false, error: String(e.message || e) }; } finally { scanning = false; }
  },
  misfire: async () => {
    if (!elm) return { ok: false, error: 'not connected' };
    scanning = true;
    try { return { ok: true, cylinders: await elm.readMisfire(8) }; } catch (e) { return { ok: false, error: String(e.message || e) }; } finally { scanning = false; }
  },
  saveReport: async text => {
    try {
      const name = 'CarDash-report-' + Date.now() + '.txt';
      const w = await Filesystem.writeFile({ path: name, data: '﻿' + text, directory: Directory.Cache, encoding: Encoding.UTF8 });
      await Share.share({ title: 'CarDash report', url: w.uri });
      return true;
    } catch (e) { return false; }
  },
  // Dash-cam recording is Windows-only for now; the camera preview itself works through getUserMedia.
  recStart: async () => '', recChunk: async () => true, recEnd: async () => true, recFolder: async () => '',
  themeList: async () => themes.list(),
  themeGet: async id => themes.get(id),
  themeRemove: async id => themes.remove(id),
  themeImport: async () => themes.importFile(),
  fullscreen: async on => { try { const el = document.documentElement; if (on === false || (on == null && document.fullscreenElement)) { await document.exitFullscreen(); return false; } await el.requestFullscreen(); return true; } catch (e) { return !!document.fullscreenElement; } },
  onLive: sub('live'), onStatus: sub('status'), onLog: sub('log'), onModProgress: sub('modprogress'),
};
window.cardash = api;
window.__cardashAndroid = true;

// Keep the screen on while the dashboard is open (car mount).
(async () => { try { if (navigator.wakeLock) { const take = async () => { try { await navigator.wakeLock.request('screen'); } catch (e) { /* ignore */ } }; await take(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') take(); }); } } catch (e) { /* ignore */ } })();
