'use strict';
// CarDash - OBD-II / ELM327 layer. Pure logic, no Electron or serial dependency.

const PIDS = {
  0x04: { key: 'load',     en: 'Engine load',        ar: 'حمل المحرك',          unit: '%',    min: 0,   max: 100,  f: a => a[0] * 100 / 255 },
  0x05: { key: 'coolant',  en: 'Coolant temp',       ar: 'حرارة المبرّد',        unit: '°C',   min: -40, max: 215,  f: a => a[0] - 40 },
  0x0B: { key: 'map',      en: 'Intake pressure',    ar: 'ضغط الشفط',           unit: 'kPa',  min: 0,   max: 255,  f: a => a[0] },
  0x0C: { key: 'rpm',      en: 'RPM',                ar: 'دورات المحرك',        unit: 'rpm',  min: 0,   max: 8000, f: a => (a[0] * 256 + a[1]) / 4, len: 2 },
  0x0D: { key: 'speed',    en: 'Speed',              ar: 'السرعة',              unit: 'km/h', min: 0,   max: 260,  f: a => a[0] },
  0x0E: { key: 'timing',   en: 'Timing advance',     ar: 'تقديم الإشعال',       unit: '°',    min: -64, max: 64,   f: a => a[0] / 2 - 64 },
  0x0F: { key: 'iat',      en: 'Intake air temp',    ar: 'حرارة هواء الشفط',    unit: '°C',   min: -40, max: 215,  f: a => a[0] - 40 },
  0x10: { key: 'maf',      en: 'Air flow (MAF)',     ar: 'تدفق الهواء',         unit: 'g/s',  min: 0,   max: 655,  f: a => (a[0] * 256 + a[1]) / 100, len: 2 },
  0x11: { key: 'throttle', en: 'Throttle',           ar: 'دواسة الوقود',        unit: '%',    min: 0,   max: 100,  f: a => a[0] * 100 / 255 },
  0x2F: { key: 'fuel',     en: 'Fuel level',         ar: 'مستوى الوقود',        unit: '%',    min: 0,   max: 100,  f: a => a[0] * 100 / 255 },
  0x42: { key: 'voltage',  en: 'Module voltage',     ar: 'جهد البطارية',        unit: 'V',    min: 8,   max: 16,   f: a => (a[0] * 256 + a[1]) / 1000, len: 2 },
  0x5C: { key: 'oil',      en: 'Oil temp',           ar: 'حرارة الزيت',         unit: '°C',   min: -40, max: 215,  f: a => a[0] - 40 },
  0x06: { key: 'stft1',    en: 'Short fuel trim B1',   ar: 'تصحيح الوقود القصير B1', unit: '%', min: -25, max: 25, f: a => (a[0] - 128) * 100 / 128 },
  0x07: { key: 'ltft1',    en: 'Long fuel trim B1',    ar: 'تصحيح الوقود الطويل B1', unit: '%', min: -25, max: 25, f: a => (a[0] - 128) * 100 / 128 },
  0x08: { key: 'stft2',    en: 'Short fuel trim B2',   ar: 'تصحيح الوقود القصير B2', unit: '%', min: -25, max: 25, f: a => (a[0] - 128) * 100 / 128 },
  0x09: { key: 'ltft2',    en: 'Long fuel trim B2',    ar: 'تصحيح الوقود الطويل B2', unit: '%', min: -25, max: 25, f: a => (a[0] - 128) * 100 / 128 },
  0x0A: { key: 'fuelpres', en: 'Fuel pressure',        ar: 'ضغط الوقود',            unit: 'kPa', min: 0, max: 765, f: a => a[0] * 3 },
  0x1F: { key: 'runtime',  en: 'Engine run time',      ar: 'مدة تشغيل المحرك',      unit: 's', min: 0, max: 65535, f: a => a[0] * 256 + a[1], len: 2 },
  0x21: { key: 'distmil',  en: 'Distance with MIL on', ar: 'المسافة والمصباح مضاء', unit: 'km', min: 0, max: 65535, f: a => a[0] * 256 + a[1], len: 2 },
  0x2C: { key: 'egr',      en: 'Commanded EGR',        ar: 'EGR المطلوب',           unit: '%', min: 0, max: 100, f: a => a[0] * 100 / 255 },
  0x2E: { key: 'purge',    en: 'Evap purge',           ar: 'تنقية التبخّر',         unit: '%', min: 0, max: 100, f: a => a[0] * 100 / 255 },
  0x31: { key: 'distclr',  en: 'Distance since codes cleared', ar: 'المسافة منذ مسح الأعطال', unit: 'km', min: 0, max: 65535, f: a => a[0] * 256 + a[1], len: 2 },
  0x33: { key: 'baro',     en: 'Barometric pressure',  ar: 'الضغط الجوي',           unit: 'kPa', min: 0, max: 255, f: a => a[0] },
  0x3C: { key: 'cat11',    en: 'Catalyst temp B1S1',   ar: 'حرارة المحفّز B1S1',    unit: '°C', min: -40, max: 6500, f: a => (a[0] * 256 + a[1]) / 10 - 40, len: 2 },
  0x43: { key: 'absload',  en: 'Absolute load',        ar: 'الحمل المطلق',          unit: '%', min: 0, max: 100, f: a => (a[0] * 256 + a[1]) * 100 / 255, len: 2 },
  0x44: { key: 'lambda',   en: 'Commanded air/fuel ratio (lambda)', ar: 'نسبة الهواء/الوقود (لامدا)', unit: 'λ', min: 0, max: 2, f: a => (a[0] * 256 + a[1]) * 2 / 65536, len: 2 },
  0x45: { key: 'reltps',   en: 'Relative throttle',    ar: 'الخانق النسبي',         unit: '%', min: 0, max: 100, f: a => a[0] * 100 / 255 },
  0x46: { key: 'ambient',  en: 'Ambient air temp',     ar: 'حرارة الجو الخارجية',   unit: '°C', min: -40, max: 215, f: a => a[0] - 40 },
  0x47: { key: 'tpsb',     en: 'Throttle B',           ar: 'الخانق B',              unit: '%', min: 0, max: 100, f: a => a[0] * 100 / 255 },
  0x49: { key: 'pedald',   en: 'Accelerator pedal D',  ar: 'دواسة الوقود D',        unit: '%', min: 0, max: 100, f: a => a[0] * 100 / 255 },
  0x4A: { key: 'pedale',   en: 'Accelerator pedal E',  ar: 'دواسة الوقود E',        unit: '%', min: 0, max: 100, f: a => a[0] * 100 / 255 },
  0x4C: { key: 'tpscmd',   en: 'Commanded throttle',   ar: 'الخانق المطلوب',        unit: '%', min: 0, max: 100, f: a => a[0] * 100 / 255 },
  0x4D: { key: 'timemil',  en: 'Time with MIL on',     ar: 'الزمن والمصباح مضاء',   unit: 'min', min: 0, max: 65535, f: a => a[0] * 256 + a[1], len: 2 },
  0x4E: { key: 'timeclr',  en: 'Time since codes cleared', ar: 'الزمن منذ مسح الأعطال', unit: 'min', min: 0, max: 65535, f: a => a[0] * 256 + a[1], len: 2 },
  0x5A: { key: 'relpedal', en: 'Relative pedal position', ar: 'موضع الدواسة النسبي', unit: '%', min: 0, max: 100, f: a => a[0] * 100 / 255 },
  0x5D: { key: 'inject',   en: 'Injection timing',     ar: 'توقيت الحقن',           unit: '°', min: -210, max: 302, f: a => (a[0] * 256 + a[1]) / 128 - 210, len: 2 },
  0x5E: { key: 'fuelrate', en: 'Engine fuel rate',     ar: 'معدل صرف الوقود',       unit: 'L/h', min: 0, max: 3276, f: a => (a[0] * 256 + a[1]) / 20, len: 2 },
  0xA6: { key: 'odometer', en: 'Odometer',             ar: 'عدّاد المسافة',         unit: 'km', min: 0, max: 429496729, f: a => (a[0] * 16777216 + a[1] * 65536 + a[2] * 256 + a[3]) / 10, len: 4 },
};

const hex2 = n => n.toString(16).toUpperCase().padStart(2, '0');

// ---- raw response helpers -------------------------------------------------
const ERROR_RE = /(NO DATA|UNABLE TO CONNECT|CAN ERROR|BUS ERROR|BUS BUSY|BUFFER FULL|FB ERROR|DATA ERROR|STOPPED|ERR\d+|^\?$)/i;

function errorOf(raw) {
  const clean = String(raw).replace(/SEARCHING\.\.\./gi, '').replace(/BUS INIT:?\s*(\.\.\.)?\s*(OK)?/gi, '');
  const m = clean.match(ERROR_RE);
  return m ? m[1].toUpperCase() : null;
}

// Returns array of hex strings (no spaces), one per logical response line.
function hexLines(raw) {
  let lines = String(raw).split(/[\r\n]+/).map(s => s.trim().toUpperCase()).filter(Boolean);
  lines = lines.filter(l => !/SEARCHING|BUS INIT|^OK$/.test(l));
  const indexed = lines.some(l => /^[0-9A-F]:/.test(l));
  if (indexed) {
    lines = lines.filter(l => !/^[0-9A-F]{3}$/.test(l)); // multi-frame length line
    return [lines.map(l => l.replace(/^[0-9A-F]:/, '').replace(/[^0-9A-F]/g, '')).join('')];
  }
  return lines.map(l => l.replace(/[^0-9A-F]/g, '')).filter(Boolean);
}

function toBytes(hex) {
  const out = [];
  for (let i = 0; i + 1 < hex.length; i += 2) out.push(parseInt(hex.slice(i, i + 2), 16));
  return out;
}

function findResponse(raw, prefixHex) {
  for (const l of hexLines(raw)) if (l.startsWith(prefixHex)) return toBytes(l.slice(prefixHex.length));
  return null;
}

// ---- decoders ---------------------------------------------------------------
function parsePid(raw, pid) {
  const def = PIDS[pid];
  if (!def) return null;
  const bytes = findResponse(raw, '41' + hex2(pid));
  if (!bytes || bytes.length < (def.len || 1)) return null;
  return def.f(bytes);
}

function parseSupported(raw, base) {
  // Several ECUs (engine, transmission...) may answer; merge what each of them supports.
  const prefix = '41' + hex2(base);
  const set = new Set();
  for (const l of hexLines(raw)) {
    if (!l.startsWith(prefix)) continue;
    const bytes = toBytes(l.slice(4));
    if (bytes.length < 4) continue;
    for (let i = 0; i < 32; i++) if (bytes[i >> 3] & (0x80 >> (i & 7))) set.add(base + i + 1);
  }
  return [...set].sort((x, y) => x - y);
}

function decodeDtc(b1, b2) {
  const letter = 'PCBU'[b1 >> 6];
  const digit = (b1 >> 4) & 3;
  return letter + digit + hex2(b1 & 0x0F).slice(1) + hex2(b2);
}

// mode: 0x43 stored, 0x47 pending, 0x4A permanent. can: protocol is ISO 15765 (has a count byte)
function parseDtcs(raw, mode, can) {
  const prefix = hex2(mode);
  const lines = hexLines(raw).filter(l => l.startsWith(prefix));
  const out = [];
  for (const l of lines) {
    let b = toBytes(l.slice(2));
    if (can) b = b.slice(1);
    for (let i = 0; i + 1 < b.length; i += 2) {
      if (b[i] === 0 && b[i + 1] === 0) continue;
      const c = decodeDtc(b[i], b[i + 1]);
      if (!out.includes(c)) out.push(c);
    }
  }
  return out;
}

const MONITORS = [
  { bit: 0, key: 'catalyst',   en: 'Catalyst',            ar: 'المحفّز' },
  { bit: 1, key: 'heatedCat',  en: 'Heated catalyst',     ar: 'المحفّز المسخّن' },
  { bit: 2, key: 'evap',       en: 'Evaporative system',  ar: 'نظام التبخّر' },
  { bit: 3, key: 'secAir',     en: 'Secondary air',       ar: 'الهواء الثانوي' },
  { bit: 4, key: 'ac',         en: 'A/C refrigerant',     ar: 'غاز التكييف' },
  { bit: 5, key: 'o2',         en: 'O2 sensor',           ar: 'حسّاس الأكسجين' },
  { bit: 6, key: 'o2Heater',   en: 'O2 sensor heater',    ar: 'مسخّن حسّاس الأكسجين' },
  { bit: 7, key: 'egr',        en: 'EGR / VVT',           ar: 'EGR / توقيت الصمامات' },
];
const CONT = [
  { bit: 0, key: 'misfire',  en: 'Misfire',           ar: 'الاحتراق الخاطئ' },
  { bit: 1, key: 'fuelSys',  en: 'Fuel system',       ar: 'نظام الوقود' },
  { bit: 2, key: 'comps',    en: 'Components',        ar: 'المكوّنات' },
];

function parseReadiness(raw) {
  const b = findResponse(raw, '4101');
  if (!b || b.length < 4) return null;
  const diesel = !!(b[1] & 0x08);
  const monitors = [];
  for (const m of CONT) {
    if (b[1] & (1 << m.bit)) monitors.push({ ...m, ready: !(b[1] & (1 << (m.bit + 4))) });
  }
  if (!diesel) {
    for (const m of MONITORS) {
      if (b[2] & (1 << m.bit)) monitors.push({ ...m, ready: !(b[3] & (1 << m.bit)) });
    }
  }
  return { mil: !!(b[0] & 0x80), count: b[0] & 0x7F, diesel, monitors };
}

function parseVin(raw) {
  const lines = hexLines(raw);
  let bytes = [];
  const all = lines.length > 0 && lines.every(l => l.startsWith('4902'));
  if (all) {
    for (const l of lines) bytes = bytes.concat(toBytes(l.slice(4)).slice(1));
  } else {
    const joined = lines.join('');
    if (!joined.startsWith('4902')) return null;
    bytes = toBytes(joined.slice(4)).slice(1);
  }
  const s = bytes.filter(c => (c >= 48 && c <= 57) || (c >= 65 && c <= 90)).map(c => String.fromCharCode(c)).join('');
  return s.length >= 17 ? s.slice(-17) : (s || null);
}

function parseVoltage(raw) {
  const m = String(raw).match(/(\d+(?:\.\d+)?)\s*V/i);
  return m ? parseFloat(m[1]) : null;
}

function isCanProtocol(dpn) {
  const m = String(dpn).trim().toUpperCase().match(/^A?([0-9A-C])$/);
  return !!m && ['6', '7', '8', '9'].includes(m[1]);
}

// ---- ELM327 client (serial queue over any transport) ------------------------
// UDS ReadDTCInformation (19 02) response: 59 02 <availMask> then 4-byte records (DTC hi, mid, lo, status)
function parseUdsDtcs(raw) {
  for (const l of hexLines(raw)) {
    if (l.startsWith('5902')) {
      const b = toBytes(l.slice(4)).slice(1);
      const out = [];
      for (let i = 0; i + 3 < b.length; i += 4) {
        if (!b[i] && !b[i + 1] && !b[i + 2]) continue;
        out.push({ code: decodeDtc(b[i], b[i + 1]), ftb: hex2(b[i + 2]), status: b[i + 3] });
      }
      return { ok: true, dtcs: out };
    }
    if (l.startsWith('7F19')) return { ok: false, nrc: l.slice(4, 6) || '' };
  }
  return null;
}

// Mode 06 on CAN: 46 MID then 8-byte records (TID, unit, value, min, max)
function parseMode06(raw, mid) {
  const b = findResponse(raw, '46' + hex2(mid));
  if (!b) return null;
  const out = [];
  for (let i = 0; i + 7 < b.length; i += 8) {
    const v = (b[i + 2] << 8) | b[i + 3], mn = (b[i + 4] << 8) | b[i + 5], mx = (b[i + 6] << 8) | b[i + 7];
    out.push({ tid: b[i], unit: b[i + 1], value: v, min: mn, max: mx, pass: v >= mn && v <= mx });
  }
  return out;
}

class Elm327 {
  constructor(transport, opts = {}) {
    this.t = transport;
    this.log = opts.log || (() => {});
    this.buf = '';
    this.pending = null;
    this.chain = Promise.resolve();
    this.can = true;
    this.supported = [];
    this.zTimeout = opts.zTimeout || 5000;
    this.t.on('data', d => this._onData(d));
    // A transport failure (write aborted, link closed) must fail the command in flight instead of hanging or crashing.
    this.t.on('error', e => this._fail(e));
    this.t.on('close', () => this._fail(new Error('connection closed')));
  }

  _fail(err) {
    const p = this.pending;
    if (p) { this.pending = null; clearTimeout(p.timer); p.reject(err instanceof Error ? err : new Error(String(err))); }
  }

  _onData(chunk) {
    this.buf += chunk;
    let i;
    while ((i = this.buf.indexOf('>')) >= 0) {
      const resp = this.buf.slice(0, i);
      this.buf = this.buf.slice(i + 1);
      const p = this.pending;
      if (p) { this.pending = null; clearTimeout(p.timer); p.resolve(resp); }
    }
  }

  send(cmd, timeout = 4000) {
    const run = () => new Promise((resolve, reject) => {
      this.buf = '';
      this.log('> ' + cmd);
      const timer = setTimeout(() => {
        this.pending = null;
        reject(new Error('timeout: ' + cmd));
      }, timeout);
      this.pending = { resolve: r => { this.log('< ' + r.replace(/[\r\n]+/g, ' | ').trim()); resolve(r); }, reject, timer };
      this.t.write(cmd + '\r');
    });
    const p = this.chain.then(run, run);
    this.chain = p.catch(() => {});
    return p;
  }

  async init() {
    const info = { version: '', protocol: '', voltage: null, carConnected: false, can: true };
    const z = await this.send('ATZ', this.zTimeout);
    info.version = (z.match(/ELM\d+[^\r\n]*/i) || [''])[0].trim();
    for (const c of ['ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATSP0']) await this.send(c, 3000);
    try { info.voltage = parseVoltage(await this.send('ATRV', 3000)); } catch (e) { /* optional */ }
    let r = '';
    try { r = await this.send('0100', 20000); } catch (e) { r = 'TIMEOUT'; }
    if (parseSupported(r, 0x00).length) {
      info.carConnected = true;
      this.supported = parseSupported(r, 0x00);
      for (const base of [0x20, 0x40, 0x60, 0x80, 0xA0, 0xC0]) {
        if (!this.supported.includes(base)) break;
        const rr = await this.send('01' + hex2(base), 6000);
        this.supported = this.supported.concat(parseSupported(rr, base));
      }
    }
    try {
      const dpn = (await this.send('ATDPN', 3000)).replace(/[\r\n]+/g, '').trim();
      info.protocol = dpn;
      this.can = isCanProtocol(dpn);
    } catch (e) { /* keep default */ }
    info.can = this.can;
    return info;
  }

  async readPid(pid) {
    const r = await this.send('01' + hex2(pid), 4000);
    if (errorOf(r)) return null;
    return parsePid(r, pid);
  }

  async readDtcs(mode) { // 3 stored, 7 pending, 0x0A permanent
    const cmd = hex2(mode);
    const r = await this.send(cmd, 8000);
    if (errorOf(r) === 'NO DATA') return [];
    if (errorOf(r)) throw new Error(errorOf(r));
    return parseDtcs(r, 0x40 + mode, this.can);
  }

  async clearDtcs() {
    const r = await this.send('04', 8000);
    if (errorOf(r)) throw new Error(errorOf(r));
    return /44/.test(r.replace(/\s/g, ''));
  }

  async readRaw(pid) {
    const r = await this.send('01' + hex2(pid), 4000);
    if (errorOf(r)) return null;
    return findResponse(r, '41' + hex2(pid));
  }

  // Find every control unit that answers on 11-bit CAN and read its fault codes (UDS 19 02). Read-only.
  async scanModules(onProgress = () => {}, ids = null) {
    const list = ids || [...Array(8).keys()].map(i => 0x7E0 + i).concat(Array.from({ length: 0x100 }, (_, i) => 0x700 + i).filter(a => a < 0x7E0 || a > 0x7E7));
    const found = [];
    try {
      await this.send('ATST19', 2000);
      for (let n = 0; n < list.length; n++) {
        const id = list[n];
        onProgress({ done: n, total: list.length, found: found.length });
        const hx = id.toString(16).toUpperCase().padStart(3, '0');
        await this.send('ATSH' + hx, 2000);
        await this.send('ATCRA' + (id + 8).toString(16).toUpperCase().padStart(3, '0'), 2000);
        const r = await this.send('3E00', 2000);
        const lines = hexLines(r);
        if (errorOf(r) || !lines.some(l => l.startsWith('7E') || l.startsWith('7F'))) continue;
        const m = { id: hx, dtcs: [], dtcSupported: false, error: null };
        try {
          const d = await this.send('1902FF', 6000);
          const p = parseUdsDtcs(d);
          if (p && p.ok) { m.dtcSupported = true; m.dtcs = p.dtcs; } else if (p) m.error = 'NRC ' + p.nrc;
        } catch (e) { m.error = String(e.message || e); }
        found.push(m);
      }
    } finally {
      try { await this.send('ATSH7DF', 2000); await this.send('ATCRA', 2000); await this.send('ATST32', 2000); } catch (e) { /* best effort */ }
    }
    return found;
  }

  // Mode 06 misfire counters per cylinder (MIDs A2.. = cylinder 1..)
  async readMisfire(cylinders = 8) {
    const out = [];
    for (let c = 1; c <= cylinders; c++) {
      const mid = 0xA1 + c;
      let r;
      try { r = await this.send('06' + hex2(mid), 4000); } catch (e) { break; }
      const recs = errorOf(r) ? null : parseMode06(r, mid);
      if (recs && recs.length) out.push({ cyl: c, tests: recs });
      else if (c > 1 && !out.length) break;
    }
    return out;
  }

  async readiness() { return parseReadiness(await this.send('0101', 5000)); }
  async readVin() { try { return parseVin(await this.send('0902', 8000)); } catch (e) { return null; } }
  async readVoltage() { return parseVoltage(await this.send('ATRV', 3000)); }
}

module.exports = {
  PIDS, MONITORS, CONT, Elm327, hex2, errorOf, hexLines, parsePid, parseSupported,
  decodeDtc, parseUdsDtcs, parseMode06, parseDtcs, parseReadiness, parseVin, parseVoltage, isCanProtocol,
};
