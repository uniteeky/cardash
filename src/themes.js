'use strict';
// Imported dashboard themes (.cardashtheme = ZIP with theme.json, theme.css and assets/*).
// Presentation only: no script is ever executed from a package. Everything is validated here, in the main process.
const fs = require('fs');
const path = require('path');
const zlib = (() => { try { return require('zlib'); } catch (e) { return null; } })();

const LIMITS = { files: 100, total: 24 * 1024 * 1024, file: 10 * 1024 * 1024, pack: 40 * 1024 * 1024 };
const LAYOUTS = ['classic', 'grid', 'decor', 'analog', 'cockpit', 'center', 'camaro', 'frame'];
const FRAME_KEYS = ['speed', 'rpm', 'coolant', 'fuel', 'voltage', 'trip', 'ambient', 'cons', 'avgcons', 'range', 'throttle', 'load', 'iat', 'oil', 'map', 'maf', 'timing'];
const ICONS = ['temp', 'fuel', 'batt', 'road', 'air', 'none'];
const COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const IMG_MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };
const ID_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;

// ---- minimal safe ZIP reader (stored + deflate, no encryption, no zip64) --------------------------------
function readZip(buf, lim = LIMITS, inflate) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new Error('الملف ليس حزمة ثيم صالحة');
  if (buf.length > lim.pack) throw new Error('الحزمة كبيرة جدًا');
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('الملف ليس ZIP صالحًا');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  if (count > lim.files) throw new Error('عدد الملفات أكبر من المسموح (' + lim.files + ')');
  const out = new Map();
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new Error('فهرس ZIP تالف');
    const flags = buf.readUInt16LE(p + 8), method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20), usize = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const lho = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nlen).toString('utf8');
    p += 46 + nlen + xlen + clen;
    if (name.endsWith('/')) continue;
    if (flags & 1) throw new Error('الحزم المشفّرة غير مدعومة');
    const clean = name.replace(/\\/g, '/');
    if (clean.startsWith('/') || /(^|\/)\.\.(\/|$)/.test(clean) || /^[a-zA-Z]:/.test(clean) || clean.includes('\0')) throw new Error('مسار غير آمن داخل الحزمة: ' + name);
    if (usize > lim.file) throw new Error('ملف أكبر من 10 MB: ' + name);
    total += usize;
    if (total > lim.total) throw new Error('الحجم بعد فك الضغط أكبر من 24 MB');
    if (lho + 30 > buf.length || buf.readUInt32LE(lho) !== 0x04034b50) throw new Error('رأس ملف تالف: ' + name);
    const ds = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
    if (ds + csize > buf.length) throw new Error('بيانات ناقصة: ' + name);
    const raw = buf.slice(ds, ds + csize);
    let data;
    if (method === 0) data = Buffer.from(raw);
    else if (method === 8) data = inflate ? Buffer.from(inflate(raw, lim.file)) : zlib.inflateRawSync(raw, { maxOutputLength: lim.file });
    else throw new Error('طريقة ضغط غير مدعومة: ' + name);
    if (data.length !== usize) throw new Error('حجم غير مطابق: ' + name);
    out.set(clean.replace(/^\.\//, ''), data);
  }
  return out;
}

// ---- package validation -----------------------------------------------------------------------------------
function str(v, max) { return typeof v === 'string' && v.length > 0 && v.length <= max; }
function assetPath(p) {
  return typeof p === 'string' && /^assets\/[A-Za-z0-9._\- \/]+$/.test(p) && !/(^|\/)\.\.(\/|$)/.test(p) && IMG_MIME[path.extname(p).toLowerCase()];
}


// ---- frame layout (schema 2): a designed bezel image with live gauges drawn underneath/over it ------------
const num = (v, lo, hi, name) => { if (typeof v !== 'number' || !isFinite(v) || v < lo || v > hi) throw new Error('قيمة غير صالحة في frame: ' + name); return v; };
const col = (v, def) => { if (v == null) return def; if (typeof v !== 'string' || !COLOR_RE.test(v)) throw new Error('لون غير صالح في frame'); return v; };
const txt = (v, max, def) => (typeof v === 'string' && v.length <= max ? v : def);
function parseFrame(f, files) {
  if (!f || typeof f !== 'object') throw new Error('frame مفقود');
  if (!assetPath(f.image) || !files.has(f.image)) throw new Error('صورة الإطار مفقودة أو غير صالحة');
  const out = { image: f.image, width: num(f.width, 320, 8000, 'width'), height: num(f.height, 180, 8000, 'height'), bg: col(f.bg, '#05070b') };
  const box = (b, name) => ({ x: num(b.x, -100, 8000, name + '.x'), y: num(b.y, -100, 8000, name + '.y'), w: num(b.w, 1, 8000, name + '.w'), h: num(b.h, 1, 8000, name + '.h'), r: b.r == null ? 0 : num(b.r, 0, 500, name + '.r') });
  out.dials = (Array.isArray(f.dials) ? f.dials : []).slice(0, 2).map((d, i) => {
    if (!d || !['speed', 'rpm'].includes(d.key)) throw new Error('عداد غير معروف في frame.dials');
    return {
      key: d.key, cx: num(d.cx, 0, 8000, 'cx'), cy: num(d.cy, 0, 8000, 'cy'), r: num(d.r, 40, 2000, 'r'),
      max: num(d.max, 1, 100000, 'max'), step: num(d.step, 1, 100000, 'step'), div: d.div == null ? 1 : num(d.div, 1, 100000, 'div'),
      start: num(d.start == null ? 225 : d.start, 0, 720, 'start'), end: num(d.end == null ? 495 : d.end, 0, 720, 'end'),
      red: d.red == null ? null : num(d.red, 0, 100000, 'red'), pad: d.pad == null ? 0 : num(d.pad, 0, 6, 'pad'),
      vy: num(d.vy == null ? d.cy + 20 : d.vy, 0, 8000, 'vy'), vsize: num(d.vsize == null ? 150 : d.vsize, 10, 600, 'vsize'),
      uy: num(d.uy == null ? d.cy + 120 : d.uy, 0, 8000, 'uy'), usize: num(d.usize == null ? 44 : d.usize, 8, 300, 'usize'),
      unit: txt(d.unit, 12, ''), sub: txt(d.sub, 12, ''), suby: d.suby == null ? null : num(d.suby, 0, 8000, 'suby'),
      c1: col(d.c1, '#1d6bff'), c2: col(d.c2, '#6fe6ff'), cred: col(d.cred, '#e9423d'), nsize: num(d.nsize == null ? 38 : d.nsize, 8, 200, 'nsize'),
      style: d.style === 'needle' ? 'needle' : 'arc', needle: d.needle !== false, ticks: d.ticks !== false, nums: d.nums !== false, arc: d.arc !== false,
      tick: col(d.tick, '#f2f5f8'), tick2: col(d.tick2, '#7e8a98'), numc: col(d.numc, '#e8eef5'), valc: col(d.valc, '#ffffff'), unitc: col(d.unitc, '#9aa5b1'),
      track: col(d.track, '#18202a'), face1: col(d.face1, '#10151c'), face2: col(d.face2, '#05070a'), needlec: col(d.needlec, '#ff3b30'),
      bands: (Array.isArray(d.bands) ? d.bands : []).slice(0, 8).map(b => ({ from: num(b.from, 0, 100000, 'bands.from'), to: num(b.to, 0, 100000, 'bands.to'), color: col(b.color, '#2a7bff') })), noval: d.noval === true,
      ring: d.ring ? col(d.ring, '#9aa5b1') : null, ringw: num(d.ringw == null ? 14 : d.ringw, 1, 80, 'ringw'), thick: num(d.thick == null ? 22 : d.thick, 2, 80, 'thick'),
    };
  });
  if (!out.dials.length) throw new Error('frame يحتاج عدادًا واحدًا على الأقل');
  if (f.backdrop != null) { if (!assetPath(f.backdrop) || !files.has(f.backdrop)) throw new Error('صورة الخلفية مفقودة'); out.backdrop = f.backdrop; }
  if (f.aclock) { const a = f.aclock; out.aclock = { cx: num(a.cx, 0, 8000, 'aclock.cx'), cy: num(a.cy, 0, 8000, 'aclock.cy'), r: num(a.r, 40, 1500, 'aclock.r'), face1: col(a.face1, '#12161c'), face2: col(a.face2, '#050608'), tick: col(a.tick, '#f2f5f8'), numc: col(a.numc, '#e8eef5'), hand: col(a.hand, '#ffffff'), sec: col(a.sec, '#ffb21a'), datec: col(a.datec, '#ffffff') }; }
  if (f.week) { const w = f.week; out.week = { x: num(w.x, 0, 8000, 'week.x'), y: num(w.y, 0, 8000, 'week.y'), w: num(w.w, 100, 4000, 'week.w'), size: num(w.size == null ? 30 : w.size, 8, 200, 'week.size'), txt: col(w.txt, '#9aa5b1'), on: col(w.on, '#ffffff'), onTxt: col(w.onTxt, '#000000') }; }
  if (f.signals) { const s = f.signals; out.signals = { size: num(s.size == null ? 90 : s.size, 20, 400, 'signals.size'), color: col(s.color, '#25e07a'), off: col(s.off, '#18342a'), left: { x: num(s.left.x, 0, 8000, 'signals.left.x'), y: num(s.left.y, 0, 8000, 'signals.left.y') }, right: { x: num(s.right.x, 0, 8000, 'signals.right.x'), y: num(s.right.y, 0, 8000, 'signals.right.y') } }; }
  if (f.media) { const m = f.media; out.media = { x: num(m.x, 0, 8000, 'media.x'), y: num(m.y, 0, 8000, 'media.y'), gap: num(m.gap == null ? 140 : m.gap, 20, 600, 'media.gap'), size: num(m.size == null ? 60 : m.size, 16, 300, 'media.size'), color: col(m.color, '#ffffff') }; }
  if (f.car) out.car = { x: num(f.car.x, 0, 8000, 'car.x'), y: num(f.car.y, 0, 8000, 'car.y'), w: num(f.car.w, 10, 8000, 'car.w'), ratio: f.car.ratio == null ? 0.64 : num(f.car.ratio, 0.1, 2, 'car.ratio'), glow: col(f.car.glow, '#ff3a1f') };
  if (f.clock) out.clock = { x: num(f.clock.x, 0, 8000, 'clock.x'), y: num(f.clock.y, 0, 8000, 'clock.y'), size: num(f.clock.size == null ? 90 : f.clock.size, 8, 400, 'clock.size'), cover: f.clock.cover ? { ...box(f.clock.cover, 'clock.cover'), fill: col(f.clock.cover.fill, '#04060a') } : null };
  out.tiles = (Array.isArray(f.tiles) ? f.tiles : []).slice(0, 8).map(t => {
    if (!t || !FRAME_KEYS.includes(t.key)) throw new Error('عنصر غير معروف في frame.tiles');
    return { key: t.key, ...box(t, 'tile'), icon: ICONS.includes(t.icon) ? t.icon : 'none', accent: col(t.accent, '#6fe6ff'), fill: col(t.fill, '#0b1017'), line: col(t.line, '#2a323d'), txt: col(t.txt, '#ffffff'), lab: col(t.lab, '#c9d2dc') };
  });
  if (f.nav) {
    out.nav = {};
    for (const k of ['main', 'side']) if (f.nav[k]) out.nav[k] = { ...box(f.nav[k], 'nav.' + k), fill: col(f.nav[k].fill, '#0a0e13'), line: col(f.nav[k].line, '#252c35'), accent: col(f.nav[k].accent, '#e9423d') };
  }
  return out;
}

function parsePackage(files) {
  const mf = files.get('theme.json');
  if (!mf) throw new Error('theme.json غير موجود في الحزمة');
  let m;
  try { m = JSON.parse(mf.toString('utf8')); } catch (e) { throw new Error('theme.json غير صالح'); }
  if (!m || typeof m !== 'object' || ![1, 2].includes(m.schema)) throw new Error('إصدار الثيم غير مدعوم (schema يجب أن يكون 1 أو 2)');
  if (typeof m.id !== 'string' || !ID_RE.test(m.id)) throw new Error('معرّف الثيم (id) غير صالح: أحرف إنجليزية صغيرة وأرقام و - فقط');
  if (!str(m.name, 80)) throw new Error('اسم الثيم مفقود');
  const layout = m.layout == null ? 'classic' : m.layout;
  if (!LAYOUTS.includes(layout)) throw new Error('تخطيط غير معروف: ' + layout);
  let sheet = m.stylesheet == null ? (m.schema === 2 && !files.has('theme.css') ? null : 'theme.css') : m.stylesheet;
  if (sheet != null && sheet !== 'theme.css' && !/^[A-Za-z0-9._-]+\.css$/.test(sheet)) throw new Error('اسم ملف التنسيق غير صالح');
  if (sheet != null && !files.has(sheet)) throw new Error('ملف التنسيق غير موجود: ' + sheet);
  let frame = null;
  if (layout === 'frame') { if (m.schema !== 2) throw new Error('تخطيط frame يتطلب schema 2'); frame = parseFrame(m.frame, files); }
  if (m.carImage != null && (!assetPath(m.carImage) || !files.has(m.carImage))) throw new Error('صورة السيارة غير صالحة أو مفقودة');
  for (const k of files.keys()) {
    if (k === 'theme.json' || k === sheet || k === 'README.md' || k === 'LICENSE' || k === 'LICENSE.txt') continue;
    if (!assetPath(k)) throw new Error('ملف غير مسموح داخل الحزمة: ' + k);
  }
  return {
    manifest: { id: m.id, name: m.name, nameAr: str(m.nameAr, 80) ? m.nameAr : m.name, version: str(m.version, 20) ? m.version : '1.0.0', layout, stylesheet: sheet, carImage: m.carImage || null },
    frame,
  };
}

// ---- CSS sanitising: remove everything that could load or run something outside the package ---------------
function dataUri(files, p) {
  const buf = files.get(p);
  if (!buf || !assetPath(p)) return null;
  return 'data:' + IMG_MIME[path.extname(p).toLowerCase()] + ';base64,' + buf.toString('base64');
}
function sanitizeCss(css, files) {
  let s = String(css).replace(/\0/g, '');
  s = s.replace(/<\/?style[^>]*>/gi, '');
  s = s.replace(/@import[^;]*;?/gi, '');
  s = s.replace(/@charset[^;]*;?/gi, '');
  s = s.replace(/@font-face\s*\{[^}]*\}/gi, '');
  s = s.replace(/expression\s*\(/gi, 'blocked(').replace(/javascript\s*:/gi, 'blocked:').replace(/-moz-binding\s*:/gi, 'blocked:').replace(/behavior\s*:/gi, 'blocked:');
  s = s.replace(/url\(\s*(['"]?)([^)'"]*)\1\s*\)/gi, (all, q, u) => {
    u = u.trim();
    if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(u)) return 'url("' + u + '")';
    const rel = u.replace(/^\.\//, '');
    const d = files ? dataUri(files, rel) : null;
    return d ? 'url("' + d + '")' : 'none';
  });
  return s;
}

// ---- store ------------------------------------------------------------------------------------------------
function install(dir, files) {
  const { manifest } = parsePackage(files);
  const target = path.join(dir, manifest.id);
  const tmp = target + '.tmp-' + process.pid;
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  for (const [name, data] of files) {
    if (name === 'README.md' || name === 'LICENSE' || name === 'LICENSE.txt') continue;
    const dest = path.join(tmp, name);
    if (!dest.startsWith(tmp + path.sep)) throw new Error('مسار غير آمن');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, data);
  }
  const existed = fs.existsSync(target);
  fs.rmSync(target, { recursive: true, force: true });
  fs.renameSync(tmp, target);
  return { ...manifest, updated: existed };
}

function loadFiles(root) {
  const files = new Map();
  const walk = (d, rel) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) walk(path.join(d, e.name), r);
      else if (e.isFile()) files.set(r, fs.readFileSync(path.join(d, e.name)));
    }
  };
  walk(root, '');
  return files;
}

function list(dir) {
  let ids = [];
  try { ids = fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory() && ID_RE.test(e.name)).map(e => e.name); } catch (e) { return []; }
  const out = [];
  for (const id of ids) {
    try { const { manifest } = parsePackage(loadFiles(path.join(dir, id))); if (manifest.id === id) out.push(manifest); } catch (e) { /* skip broken */ }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

function build(files) {
  const { manifest, frame } = parsePackage(files);
  const out = { ...manifest, css: manifest.stylesheet ? sanitizeCss(files.get(manifest.stylesheet).toString('utf8'), files) : '', carImage: manifest.carImage ? dataUri(files, manifest.carImage) : null };
  if (frame) out.frame = { ...frame, imageData: dataUri(files, frame.image), backdropData: frame.backdrop ? dataUri(files, frame.backdrop) : null };
  return out;
}

function get(dir, id) {
  if (!ID_RE.test(id || '')) throw new Error('معرّف غير صالح');
  return build(loadFiles(path.join(dir, id)));
}

function remove(dir, id) {
  if (!ID_RE.test(id || '')) throw new Error('معرّف غير صالح');
  fs.rmSync(path.join(dir, id), { recursive: true, force: true });
}

module.exports = { readZip, parsePackage, parseFrame, build, sanitizeCss, install, list, get, remove, LIMITS, LAYOUTS, ID_RE };
