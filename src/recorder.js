'use strict';
// Dash-cam file store: segment files in one folder, oldest CarDash recordings pruned when over the size limit.
const fs = require('fs');
const path = require('path');
const NAME_RE = /^CarDash-\d{8}-\d{6}\.webm$/;

class RecStore {
  constructor(dir) { this.dir = dir; this.fd = null; this.file = null; }
  start(now = new Date()) {
    fs.mkdirSync(this.dir, { recursive: true });
    this.end();
    const p = n => String(n).padStart(2, '0');
    const name = `CarDash-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}.webm`;
    this.file = path.join(this.dir, name);
    this.fd = fs.openSync(this.file, 'a');
    return this.file;
  }
  append(buf) { if (this.fd !== null) fs.writeSync(this.fd, buf); }
  end() { if (this.fd !== null) { try { fs.closeSync(this.fd); } catch (_) { /* ignore */ } this.fd = null; } }
  // Deletes the oldest CarDash recordings (never the one being written) until the total is within maxBytes.
  prune(maxBytes) {
    let files;
    try { files = fs.readdirSync(this.dir).filter(n => NAME_RE.test(n)); } catch (_) { return []; }
    const info = files.map(n => { const f = path.join(this.dir, n); const st = fs.statSync(f); return { f, size: st.size, t: st.mtimeMs }; }).sort((a, b) => a.t - b.t);
    let total = info.reduce((s, x) => s + x.size, 0);
    const removed = [];
    for (const x of info) {
      if (total <= maxBytes) break;
      if (x.f === this.file && this.fd !== null) continue;
      try { fs.unlinkSync(x.f); total -= x.size; removed.push(x.f); } catch (_) { /* ignore */ }
    }
    return removed;
  }
}
module.exports = { RecStore, NAME_RE };
