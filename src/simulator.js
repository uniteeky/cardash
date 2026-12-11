'use strict';
// Fake ELM327 adapter (demo mode and tests). Emulates a CAN gasoline car with two stored DTCs.
const { EventEmitter } = require('events');
const { hex2 } = require('./obd');

function mask(list, base) {
  const b = [0, 0, 0, 0];
  for (const p of list) if (p > base && p <= base + 32) { const i = p - base - 1; b[i >> 3] |= 0x80 >> (i & 7); }
  return b.map(hex2).join(' ');
}

class SimTransport extends EventEmitter {
  constructor() {
    super();
    this.t0 = Date.now();
    this.dtcs = [[0x03, 0x01], [0x04, 0x20]]; // P0301, P0420
    this.supp = [0x01, 0x04, 0x05, 0x06, 0x07, 0x0B, 0x0C, 0x0D, 0x0E, 0x0F, 0x10, 0x11, 0x1F, 0x20, 0x2F, 0x33, 0x40, 0x42, 0x46, 0x5C];
  }
  open() { return Promise.resolve(); }
  close() { this.removeAllListeners(); }
  write(s) {
    const cmd = s.replace(/[\s]/g, '').toUpperCase();
    setTimeout(() => this.emit('data', this.reply(cmd) + '\r\r>'), 15);
  }
  reply(c) {
    const s = (Date.now() - this.t0) / 1000;
    const rpm = 900 + (Math.sin(s / 3) + 1) * 1600;
    const spd = Math.max(0, (Math.sin(s / 5) + 1) * 60);
    const byte = v => hex2(Math.max(0, Math.min(255, Math.round(v))));
    if (c.startsWith('ATSH')) { this.sh = c.slice(4); return 'OK'; }
    if (c === '3E00') return ['7E0', '7E2', '7C0'].includes(this.sh) ? '7E 00' : 'NO DATA';
    if (c === '1902FF') {
      if (this.sh === '7E0') return '59 02 FF 03 01 00 2F 04 20 00 08';
      if (this.sh === '7E2') return '59 02 FF';
      if (this.sh === '7C0') return '7F 19 11';
    }
    if (/^06A[2-9]$/.test(c)) { const n = parseInt(c.slice(3), 16) - 2; return '46 ' + c.slice(2) + ' 0B 24 ' + (n === 1 ? '00 07' : '00 00') + ' 00 00 00 0A 0C 24 00 00 00 00 00 01'; }
    if (/^06A[A-F]$/.test(c)) return 'NO DATA';
    if (c === 'ATZ') return 'ELM327 v1.5';
    if (c === 'ATDPN') return 'A6';
    if (c === 'ATRV') return '12.6V';
    if (c.startsWith('AT')) return 'OK';
    if (c === '0100') return '41 00 ' + mask(this.supp, 0);
    if (c === '0120') return '41 20 ' + mask(this.supp, 0x20);
    if (c === '0140') return '41 40 ' + mask(this.supp, 0x40);
    if (c === '0101') return '41 01 ' + hex2(0x80 | this.dtcs.length) + ' 07 65 04';
    if (c === '010C') { const v = Math.round(rpm * 4); return '41 0C ' + hex2(v >> 8) + ' ' + hex2(v & 255); }
    if (c === '010D') return '41 0D ' + byte(spd);
    if (c === '0105') return '41 05 ' + byte(40 + 88 + Math.sin(s / 20) * 3);
    if (c === '010F') return '41 0F ' + byte(40 + 32);
    if (c === '0111') return '41 11 ' + byte(((Math.sin(s / 3) + 1) / 2) * 60 * 2.55 + 20);
    if (c === '0104') return '41 04 ' + byte(((Math.sin(s / 3) + 1) / 2) * 70 * 2.55 + 20);
    if (c === '010B') return '41 0B ' + byte(30 + (Math.sin(s / 3) + 1) * 30);
    if (c === '010E') return '41 0E ' + byte((12 + 64) * 2);
    if (c === '0110') { const v = Math.round((2 + (Math.sin(s / 3) + 1) * 20) * 100); return '41 10 ' + hex2(v >> 8) + ' ' + hex2(v & 255); }
    if (c === '0106') return '41 06 ' + byte(128 + Math.sin(s) * 6);
    if (c === '0107') return '41 07 ' + byte(128 + 3);
    if (c === '011F') { const v = Math.round(s); return '41 1F ' + hex2(v >> 8) + ' ' + hex2(v & 255); }
    if (c === '0133') return '41 33 ' + byte(101);
    if (c === '0146') return '41 46 ' + byte(40 + 31);
    if (c === '012F') return '41 2F ' + byte(0.62 * 255);
    if (c === '0142') { const v = 14100; return '41 42 ' + hex2(v >> 8) + ' ' + hex2(v & 255); }
    if (c === '015C') return '41 5C ' + byte(40 + 96);
    if (c === '03') return '43 ' + hex2(this.dtcs.length) + ' ' + this.dtcs.map(d => hex2(d[0]) + ' ' + hex2(d[1])).join(' ');
    if (c === '07') return '47 00';
    if (c === '0A') return 'NO DATA';
    if (c === '04') { this.dtcs = []; return '44'; }
    if (c === '0902') {
      const v = Buffer.from('SIMULATEDVIN00001', 'ascii');
      const h = [...v].map(hex2);
      return '014\r0: 49 02 01 ' + h.slice(0, 3).join(' ') + '\r1: ' + h.slice(3, 10).join(' ') + '\r2: ' + h.slice(10).join(' ');
    }
    return '?';
  }
}
module.exports = { SimTransport };
