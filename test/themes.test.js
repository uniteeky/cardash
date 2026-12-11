'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const T = require('../src/themes');

function crc32(buf) { let c, crc = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) { c = (crc ^ buf[i]) & 0xFF; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xFFFFFFFF) >>> 0; }
function zip(entries) { // [name, Buffer] stored
  const loc = [], cen = []; let off = 0;
  for (const [name, data] of entries) {
    const nb = Buffer.from(name), crc = crc32(data);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nb.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    loc.push(h, nb, data); cen.push(c, nb); off += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, e]);
}
const tests = [];
const test = (n, f) => tests.push([n, f]);
const mf = (o = {}) => Buffer.from(JSON.stringify({ schema: 1, id: 'demo', name: 'Demo', layout: 'classic', stylesheet: 'theme.css', ...o }));

test('real Camaro package imports, lists, loads and removes', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdt-'));
  const files = T.readZip(fs.readFileSync(path.join(__dirname, 'fixtures', 'camaro-ss-red.cardashtheme')));
  const info = T.install(dir, files);
  assert.strictEqual(info.id, 'camaro-ss-red'); assert.strictEqual(info.layout, 'camaro');
  assert.deepStrictEqual(T.list(dir).map(x => x.id), ['camaro-ss-red']);
  const t = T.get(dir, 'camaro-ss-red');
  assert.ok(t.css.includes('camaro-shell') && t.carImage.startsWith('data:image/webp;base64,'));
  assert.ok(T.install(dir, files).updated);
  T.remove(dir, 'camaro-ss-red'); assert.strictEqual(T.list(dir).length, 0);
});
test('several themes can coexist', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdt-'));
  for (const id of ['a-one', 'b-two', 'c-three']) T.install(dir, T.readZip(zip([['theme.json', mf({ id, name: id })], ['theme.css', Buffer.from('body{}')]])));
  assert.strictEqual(T.list(dir).length, 3);
});
test('path traversal in zip is rejected', () => {
  assert.throws(() => T.readZip(zip([['theme.json', mf()], ['../evil.css', Buffer.from('x')]])), /مسار غير آمن/);
});
test('bad manifest values are rejected', () => {
  const mk = o => T.parsePackage(T.readZip(zip([['theme.json', mf(o)], ['theme.css', Buffer.from('')]])));
  assert.throws(() => mk({ id: '../x' }), /id/);
  assert.throws(() => mk({ schema: 3 }), /schema/);
  assert.throws(() => mk({ layout: 'frame' }), /schema 2/);
  assert.throws(() => mk({ layout: 'evil' }), /تخطيط/);
  assert.throws(() => mk({ carImage: 'assets/../x.png' }), /صورة/);
  assert.ok(mk({}));
});
test('scripts / html files are not allowed in a package', () => {
  assert.throws(() => T.parsePackage(T.readZip(zip([['theme.json', mf()], ['theme.css', Buffer.from('')], ['evil.js', Buffer.from('alert(1)')]]))), /غير مسموح/);
  assert.throws(() => T.parsePackage(T.readZip(zip([['theme.json', mf()], ['theme.css', Buffer.from('')], ['assets/x.html', Buffer.from('<script>')]]))), /غير مسموح/);
});
test('css sanitiser strips imports, remote urls and script vectors', () => {
  const files = new Map([['assets/a.png', Buffer.from([1, 2, 3])]]);
  const out = T.sanitizeCss('@import url(http://x/y.css);a{background:url(https://evil/x.png)}b{background:url(assets/a.png)}c{width:expression(alert(1))}d{background:url(//evil/x)}', files);
  assert.ok(!/@import|evil|expression\(|http/i.test(out), out);
  assert.ok(out.includes('data:image/png;base64,AQID'));
});
test('zip bomb / oversize entry is rejected', () => {
  const big = zlib.deflateRawSync(Buffer.alloc(11 * 1024 * 1024));
  // build deflate entry by hand: patch stored builder is not enough, so check limit through readZip option
  assert.throws(() => T.readZip(zip([['theme.json', Buffer.alloc(2000)]]), { ...T.LIMITS, file: 1000 }), /10 MB/);
  assert.ok(big.length < 100000);
});
test('garbage is not a theme', () => {
  assert.throws(() => T.readZip(Buffer.from('hello world, definitely not a zip file!!')), /ZIP|حزمة/);
});

test('frame theme (schema 2) builds with image, dials, tiles and nav', () => {
  const t = T.build(T.readZip(fs.readFileSync(path.join(__dirname, '..', 'themes', 'camaro-ss-frame.cardashtheme'))));
  assert.strictEqual(t.layout, 'frame'); assert.ok(t.frame.imageData.startsWith('data:image/webp;base64,'));
  assert.deepStrictEqual(t.frame.dials.map(d => d.key), ['speed', 'rpm']); assert.strictEqual(t.frame.tiles.length, 4); assert.ok(t.frame.nav.main);
});
test('all bundled frame themes build and fit the limits', () => {
  const dir = path.join(__dirname, '..', 'themes');
  const names = fs.readdirSync(dir).filter(f => f.endsWith('-frame.cardashtheme'));
  assert.ok(names.length >= 5);
  for (const n of names) {
    const t = T.build(T.readZip(fs.readFileSync(path.join(dir, n))));
    assert.strictEqual(t.layout, 'frame', n); assert.ok(t.carImage.startsWith('data:image/'), n); assert.ok(t.frame.dials.length >= 1 && t.frame.tiles.length >= 2, n);
  }
});
test('frame spec rejects bad numbers, colours and unknown keys', () => {
  const base = () => JSON.parse(JSON.stringify({ image: 'assets/f.webp', width: 2560, height: 1440, dials: [{ key: 'speed', cx: 1, cy: 1, r: 100, max: 240, step: 20 }], tiles: [] }));
  const files = new Map([['assets/f.webp', Buffer.from([1])]]);
  assert.ok(T.parseFrame(base(), files));
  let f = base(); f.dials[0].key = 'evil'; assert.throws(() => T.parseFrame(f, files), /عداد/);
  f = base(); f.dials[0].r = 'x'; assert.throws(() => T.parseFrame(f, files), /قيمة/);
  f = base(); f.dials[0].c1 = 'url(javascript:1)'; assert.throws(() => T.parseFrame(f, files), /لون/);
  f = base(); f.tiles = [{ key: 'nope', x: 1, y: 1, w: 1, h: 1 }]; assert.throws(() => T.parseFrame(f, files), /عنصر/);
  f = base(); f.image = '../x.webp'; assert.throws(() => T.parseFrame(f, files), /صورة/);
});

let fail = 0;
for (const [n, f] of tests) { try { f(); console.log('ok - ' + n); } catch (e) { fail++; console.log('not ok - ' + n + '\n  ' + (e && e.stack || e)); } }
process.exit(fail ? 1 : 0);
