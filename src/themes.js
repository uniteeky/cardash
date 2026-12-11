'use strict';
// Imported dashboard themes (.cardashtheme = ZIP with theme.json, theme.css and assets/*).
// Presentation only: no script is ever executed from a package. Everything is validated here, in the main process.
const fs = require('fs');
const path = require('path');
const zlib = (() => { try { return require('zlib'); } catch (e) { return null; } })();

const LIMITS = { files: 100, total: 24 * 1024 * 1024, file: 10 * 1024 * 1024, pack: 40 * 1024 * 1024 };
const LAYOUTS = ['classic', 'grid', 'decor', 'analog', 'cockpit', 'center', 'camaro'];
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

function parsePackage(files) {
  const mf = files.get('theme.json');
  if (!mf) throw new Error('theme.json غير موجود في الحزمة');
  let m;
  try { m = JSON.parse(mf.toString('utf8')); } catch (e) { throw new Error('theme.json غير صالح'); }
  if (!m || typeof m !== 'object' || m.schema !== 1) throw new Error('إصدار الثيم غير مدعوم (schema يجب أن يكون 1)');
  if (typeof m.id !== 'string' || !ID_RE.test(m.id)) throw new Error('معرّف الثيم (id) غير صالح: أحرف إنجليزية صغيرة وأرقام و - فقط');
  if (!str(m.name, 80)) throw new Error('اسم الثيم مفقود');
  const layout = m.layout == null ? 'classic' : m.layout;
  if (!LAYOUTS.includes(layout)) throw new Error('تخطيط غير معروف: ' + layout);
  const sheet = m.stylesheet == null ? 'theme.css' : m.stylesheet;
  if (sheet !== 'theme.css' && !/^[A-Za-z0-9._-]+\.css$/.test(sheet)) throw new Error('اسم ملف التنسيق غير صالح');
  if (!files.has(sheet)) throw new Error('ملف التنسيق غير موجود: ' + sheet);
  if (m.carImage != null && (!assetPath(m.carImage) || !files.has(m.carImage))) throw new Error('صورة السيارة غير صالحة أو مفقودة');
  for (const k of files.keys()) {
    if (k === 'theme.json' || k === sheet || k === 'README.md' || k === 'LICENSE' || k === 'LICENSE.txt') continue;
    if (!assetPath(k)) throw new Error('ملف غير مسموح داخل الحزمة: ' + k);
  }
  return {
    manifest: { id: m.id, name: m.name, nameAr: str(m.nameAr, 80) ? m.nameAr : m.name, version: str(m.version, 20) ? m.version : '1.0.0', layout, stylesheet: sheet, carImage: m.carImage || null },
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
  const { manifest } = parsePackage(files);
  return { ...manifest, css: sanitizeCss(files.get(manifest.stylesheet).toString('utf8'), files), carImage: manifest.carImage ? dataUri(files, manifest.carImage) : null };
}

function get(dir, id) {
  if (!ID_RE.test(id || '')) throw new Error('معرّف غير صالح');
  return build(loadFiles(path.join(dir, id)));
}

function remove(dir, id) {
  if (!ID_RE.test(id || '')) throw new Error('معرّف غير صالح');
  fs.rmSync(path.join(dir, id), { recursive: true, force: true });
}

module.exports = { readZip, parsePackage, build, sanitizeCss, install, list, get, remove, LIMITS, LAYOUTS, ID_RE };
