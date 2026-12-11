// Minimal EventEmitter for the browser bundle (obd.js / simulator.js only use on/emit/removeListener).
class EventEmitter {
  constructor() { this._h = {}; }
  on(n, f) { (this._h[n] = this._h[n] || []).push(f); return this; }
  addListener(n, f) { return this.on(n, f); }
  once(n, f) { const w = (...a) => { this.off(n, w); f(...a); }; return this.on(n, w); }
  off(n, f) { this._h[n] = (this._h[n] || []).filter(x => x !== f); return this; }
  removeListener(n, f) { return this.off(n, f); }
  removeAllListeners(n) { if (n) delete this._h[n]; else this._h = {}; return this; }
  emit(n, ...a) { const l = this._h[n]; if (!l || !l.length) return false; for (const f of l.slice()) f(...a); return true; }
}
module.exports = { EventEmitter };
