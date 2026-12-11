'use strict';
const { app, BrowserWindow, ipcMain, dialog, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const obd = require('./obd');
const dtc = require('./dtc');
const { SimTransport } = require('./simulator');
const { SerialTransport, listPorts } = require('./transport');
const conn = require('./connect');
const { RecStore } = require('./recorder');
const themes = require('./themes');

process.on('uncaughtException', e => { try { send('log', 'uncaught: ' + (e && e.stack || e)); } catch (_) { /* ignore */ } });
process.on('unhandledRejection', e => { try { send('log', 'unhandled: ' + (e && e.stack || e)); } catch (_) { /* ignore */ } });

let win = null;
let transport = null;
let elm = null;
let running = false;
let scanning = false;
let livePids = [0x0C, 0x0D, 0x05, 0x11];

const send = (ch, d) => { if (win && !win.isDestroyed()) win.webContents.send(ch, d); };
const status = (state, extra = {}) => send('status', { state, ...extra });

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600, backgroundColor: '#0b0f14', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false, webviewTag: true, autoplayPolicy: 'no-user-gesture-required' },
  });
  win.webContents.on('before-input-event', (ev, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { ev.preventDefault(); win.setFullScreen(!win.isFullScreen()); }
    else if (input.key === 'Escape' && win.isFullScreen()) { win.setFullScreen(false); }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}

async function teardown() {
  running = false;
  const t = transport; transport = null; elm = null;
  if (t) { try { await t.close(); } catch (e) { /* ignore */ } }
}

async function pollLoop(myElm) {
  // The supported-PID list is only a hint (several ECUs answer and clones report it badly): ask for every selected PID,
  // and back off on the ones the car does not answer.
  const miss = {};
  let cycle = 0, idle = 0;
  while (running && elm === myElm) {
    if (scanning) { await new Promise(r => setTimeout(r, 200)); continue; }
    cycle++;
    let got = 0, asked = 0;
    for (const pid of livePids.slice()) {
      if (!running || elm !== myElm) return;
      if ((miss[pid] || 0) >= 3 && cycle % 15 !== 0) continue;
      asked++;
      try {
        const v = await myElm.readPid(pid);
        if (v !== null) { miss[pid] = 0; got++; send('live', { pid, key: obd.PIDS[pid].key, value: v }); }
        else miss[pid] = (miss[pid] || 0) + 1;
      } catch (e) {
        if (++idle > 5) { status('lost', { message: String(e.message || e) }); running = false; return; }
      }
    }
    if (asked === 0) { await new Promise(r => setTimeout(r, 300)); continue; }
    if (got) idle = 0;
    else if (++idle > 20) { status('lost', { message: 'No data from the car. Is the ignition on?' }); idle = 0; }
  }
}

const rec = new RecStore(path.join(app.getPath('videos'), 'CarDash'));
const gb = v => Math.max(1, Number(v) || 5) * 1e9;
ipcMain.handle('recStart', (_e, maxGb) => { rec.prune(gb(maxGb)); return rec.start(); });
ipcMain.handle('recChunk', (_e, buf) => { rec.append(Buffer.from(buf)); return true; });
ipcMain.handle('recEnd', (_e, maxGb) => { rec.end(); rec.prune(gb(maxGb)); return true; });
ipcMain.handle('recFolder', () => { fs.mkdirSync(rec.dir, { recursive: true }); return shell.openPath(rec.dir); });

ipcMain.handle('scanAll', async () => {
  if (!elm) return { ok: false, error: 'not connected' };
  scanning = true;
  try {
    const supported = elm.supported.slice();
    const bitmaskPids = new Set([0x00, 0x20, 0x40, 0x60, 0x80, 0xA0, 0xC0]);
    const rows = [];
    for (const pid of supported.filter(p => !bitmaskPids.has(p))) {
      const def = obd.PIDS[pid];
      const row = { pid, hex: obd.hex2(pid), known: !!def };
      if (def) { row.en = def.en; row.ar = def.ar; row.unit = def.unit; }
      try {
        const b = await elm.readRaw(pid);
        row.raw = b ? b.map(obd.hex2).join(' ') : null;
        if (def && b && b.length >= (def.len || 1)) row.value = def.f(b);
      } catch (e) { row.error = String(e.message || e); }
      rows.push(row);
    }
    let vin = null; try { vin = await elm.readVin(); } catch (e) { /* optional */ }
    return { ok: true, supported, rows, vin };
  } finally { scanning = false; }
});

ipcMain.handle('ports', async () => { try { return await listPorts(); } catch (e) { return []; } });
ipcMain.handle('pids', () => Object.entries(obd.PIDS).map(([id, d]) => ({ id: +id, key: d.key, en: d.en, ar: d.ar, unit: d.unit, min: d.min, max: d.max })));
ipcMain.handle('describe', (_e, code, lang) => dtc.describe(code, lang));

ipcMain.handle('setLive', (_e, list) => { livePids = list.filter(p => obd.PIDS[p]); return livePids; });

ipcMain.handle('connect', async (_e, opts) => {
  await teardown();
  status('connecting');
  const log = l => send('log', l);
  log('CarDash ' + app.getVersion());
  try {
    let r;
    if (opts.demo) {
      const t = new SimTransport();
      await t.open();
      const e = new obd.Elm327(t, { log });
      r = { elm: e, transport: t, info: await e.init() };
      r.elm.demo = true;
    } else {
      const make = (p, b) => new SerialTransport(p, b);
      r = opts.port === 'auto' || !opts.port
        ? await conn.autoConnect({ list: listPorts, make, baud: opts.baud, log })
        : await conn.connectPort({ make, path: opts.port, baud: opts.baud, log });
    }
    transport = r.transport;
    elm = r.elm;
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
    const code = conn.classify(e);
    status('disconnected', { message: String(e.message || e) });
    return { ok: false, error: String(e.message || e), code };
  }
});

ipcMain.handle('disconnect', async () => { await teardown(); status('disconnected'); return true; });

ipcMain.handle('diagnose', async () => {
  if (!elm) return { ok: false, error: 'not connected' };
  const out = { ok: true, stored: [], pending: [], permanent: [], readiness: null, vin: null, voltage: null };
  try {
    out.stored = await elm.readDtcs(0x03);
    try { out.pending = await elm.readDtcs(0x07); } catch (e) { /* optional */ }
    try { out.permanent = await elm.readDtcs(0x0A); } catch (e) { /* optional */ }
    out.readiness = await elm.readiness();
    out.vin = await elm.readVin();
    try { out.voltage = await elm.readVoltage(); } catch (e) { /* optional */ }
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
  return out;
});

ipcMain.handle('scanModules', async () => {
  if (!elm) return { ok: false, error: 'not connected' };
  scanning = true;
  try {
    const modules = await elm.scanModules(pr => send('modprogress', pr));
    return { ok: true, modules };
  } catch (e) { return { ok: false, error: String(e.message || e) }; } finally { scanning = false; }
});

ipcMain.handle('misfire', async () => {
  if (!elm) return { ok: false, error: 'not connected' };
  scanning = true;
  try { return { ok: true, cylinders: await elm.readMisfire(8) }; }
  catch (e) { return { ok: false, error: String(e.message || e) }; } finally { scanning = false; }
});

ipcMain.handle('clearDtcs', async () => {
  if (!elm) return { ok: false, error: 'not connected' };
  try { return { ok: await elm.clearDtcs() }; } catch (e) { return { ok: false, error: String(e.message || e) }; }
});

ipcMain.handle('saveReport', async (_e, text) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: 'CarDash-report.txt', filters: [{ name: 'Text', extensions: ['txt'] }] });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, '﻿' + text, 'utf8');
  return true;
});

// ---- imported themes (.cardashtheme) and full screen ----
const themesDir = () => path.join(app.getPath('userData'), 'themes');
ipcMain.handle('themeList', () => { try { return themes.list(themesDir()); } catch (e) { return []; } });
ipcMain.handle('themeGet', (_e, id) => { try { return { ok: true, theme: themes.get(themesDir(), String(id)) }; } catch (e) { return { ok: false, error: String(e.message || e) }; } });
ipcMain.handle('themeRemove', (_e, id) => { try { themes.remove(themesDir(), String(id)); return true; } catch (e) { return false; } });
ipcMain.handle('themeImport', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'CarDash theme', properties: ['openFile'], filters: [{ name: 'CarDash theme', extensions: ['cardashtheme', 'zip'] }] });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  try {
    const st = fs.statSync(r.filePaths[0]);
    if (st.size > themes.LIMITS.pack) throw new Error('الحزمة كبيرة جدًا');
    const files = themes.readZip(fs.readFileSync(r.filePaths[0]));
    const info = themes.install(themesDir(), files);
    return { ok: true, theme: info };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});
ipcMain.handle('fullscreen', (_e, on) => {
  if (!win || win.isDestroyed()) return false;
  win.setFullScreen(typeof on === 'boolean' ? on : !win.isFullScreen());
  return win.isFullScreen();
});

app.whenReady().then(() => {
  // Only the camera is ever needed; everything else stays denied.
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'media'));
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => perm === 'media');
  const yts = session.fromPartition('persist:yt');
  yts.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'fullscreen'));
  yts.setPermissionCheckHandler((_wc, perm) => perm === 'fullscreen');
  createWindow();
});
const YT_OK = /(^|\.)(youtube\.com|youtu\.be|google\.com|gstatic\.com|googlevideo\.com|ytimg\.com|googleusercontent\.com|youtube-nocookie\.com)$/;
const ytAllowed = u => { try { const x = new URL(u); return x.protocol === 'https:' && YT_OK.test(x.hostname); } catch (e) { return false; } };
app.on('web-contents-created', (_e, wc) => {
  wc.on('will-attach-webview', (ev, prefs, params) => {
    delete prefs.preload; prefs.nodeIntegration = false; prefs.contextIsolation = true;
    if (params.partition !== 'persist:yt' || !(params.src === 'about:blank' || ytAllowed(params.src))) ev.preventDefault();
  });
  if (wc.getType() === 'webview') {
    wc.setWindowOpenHandler(({ url }) => { if (ytAllowed(url)) wc.loadURL(url); return { action: 'deny' }; });
    wc.on('will-navigate', (ev, url) => { if (!ytAllowed(url)) ev.preventDefault(); });
    wc.on('will-redirect', (ev, url) => { if (!ytAllowed(url)) ev.preventDefault(); });
  }
});
app.on('window-all-closed', async () => { rec.end(); await teardown(); app.quit(); });
