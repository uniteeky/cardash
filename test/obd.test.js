'use strict';
const assert = require('assert');
const o = require('../src/obd');
const { SimTransport } = require('../src/simulator');
const dtc = require('../src/dtc');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('RPM / speed / temp / throttle decoding', () => {
  assert.strictEqual(o.parsePid('41 0C 1A F8 \r', 0x0C), 1726);
  assert.strictEqual(o.parsePid('410D3C', 0x0D), 60);
  assert.strictEqual(o.parsePid('41 05 7B', 0x05), 83);
  assert.strictEqual(o.parsePid('41 11 FF', 0x11), 100);
  assert.ok(Math.abs(o.parsePid('41 42 36 F4', 0x42) - 14.068) < 1e-9);
  assert.strictEqual(o.parsePid('NO DATA', 0x0C), null);
});
t('SEARCHING... prefix and errors', () => {
  assert.strictEqual(o.parsePid('SEARCHING...\r41 0D 20\r', 0x0D), 32);
  assert.strictEqual(o.errorOf('UNABLE TO CONNECT'), 'UNABLE TO CONNECT');
  assert.strictEqual(o.errorOf('41 0D 20'), null);
  assert.strictEqual(o.errorOf('SEARCHING...\r41 0D 20'), null);
});
t('supported PID bitmask', () => {
  assert.deepStrictEqual(o.parseSupported('41 00 BE 3F A8 13', 0x00).slice(0, 6), [1, 3, 4, 5, 6, 7]);
  assert.ok(o.parseSupported('41 00 BE 3F A8 13', 0x00).includes(0x20) === true);
});
t('UDS 19 02 DTC parsing and negative response', () => {
  const r = o.parseUdsDtcs('59 02 FF 03 01 00 2F 04 20 00 08');
  assert.deepStrictEqual(r.dtcs.map(d => d.code), ['P0301', 'P0420']);
  assert.strictEqual(o.parseUdsDtcs('7F 19 11').ok, false);
  assert.strictEqual(o.parseUdsDtcs('59 02 FF').dtcs.length, 0);
});
t('mode 06 misfire record parsing', () => {
  const r = o.parseMode06('46 A3 0B 24 00 07 00 00 00 0A', 0xA3);
  assert.strictEqual(r[0].value, 7); assert.strictEqual(r[0].max, 10); assert.ok(r[0].pass);
});
t('extra standard PIDs: ambient, trims, fuel rate, odometer, run time', () => {
  assert.strictEqual(o.parsePid('41 46 3C', 0x46), 20);
  assert.strictEqual(o.parsePid('41 06 80', 0x06), 0);
  assert.ok(Math.abs(o.parsePid('41 06 90', 0x06) - 12.5) < 1e-9);
  assert.strictEqual(o.parsePid('41 5E 00 64', 0x5E), 5);
  assert.strictEqual(o.parsePid('41 A6 00 01 86 A0', 0xA6), 10000);
  assert.strictEqual(o.parsePid('41 1F 01 2C', 0x1F), 300);
  assert.strictEqual(o.parsePid('41 33 65', 0x33), 101);
  assert.strictEqual(o.parsePid('41 46', 0x46), null);
});
t('supported PIDs are merged across several ECUs', () => {
  const raw = '41 00 80 00 00 01\r41 00 18 18 00 01\r';
  const l = o.parseSupported(raw, 0x00);
  assert.ok(l.includes(1) && l.includes(4) && l.includes(5) && l.includes(0x0C) && l.includes(0x0D) && l.includes(0x20));
});
t('DTC decoding (P/C/B/U)', () => {
  assert.strictEqual(o.decodeDtc(0x01, 0x33), 'P0133');
  assert.strictEqual(o.decodeDtc(0x43, 0x00), 'C0300');
  assert.strictEqual(o.decodeDtc(0x81, 0x23), 'B0123');
  assert.strictEqual(o.decodeDtc(0xC1, 0x00), 'U0100');
  assert.strictEqual(o.decodeDtc(0x17, 0x16), 'P1716');
  assert.strictEqual(o.decodeDtc(0x23, 0x45), 'P2345');
});
t('mode 03 CAN: count byte skipped, padding ignored', () => {
  assert.deepStrictEqual(o.parseDtcs('43 02 03 01 04 20', 0x43, true), ['P0301', 'P0420']);
  assert.deepStrictEqual(o.parseDtcs('43 00', 0x43, true), []);
  assert.deepStrictEqual(o.parseDtcs('43 01 01 33 00 00 00 00', 0x43, true), ['P0133']);
});
t('mode 03 non-CAN: no count byte, two ECUs, no duplicates', () => {
  assert.deepStrictEqual(o.parseDtcs('43 01 33 00 00 00 00\r43 01 33 04 20 00 00', 0x43, false), ['P0133', 'P0420']);
});
t('mode 03 multi-frame (more than 2 codes)', () => {
  const raw = '00A\r0: 43 03 01 33 04 20\r1: 03 01 00 00 00 00\r';
  assert.deepStrictEqual(o.parseDtcs(raw, 0x43, true), ['P0133', 'P0420', 'P0301']);
});
t('readiness monitors', () => {
  const r = o.parseReadiness('41 01 82 07 65 04');
  assert.strictEqual(r.mil, true); assert.strictEqual(r.count, 2); assert.strictEqual(r.diesel, false);
  const evap = r.monitors.find(m => m.key === 'evap'); assert.strictEqual(evap.ready, false);
  assert.strictEqual(r.monitors.find(m => m.key === 'catalyst').ready, true);
  assert.strictEqual(o.parseReadiness('41 01 00 07 65 00').mil, false);
});
t('VIN multi-frame (CAN) and per-ECU lines (non-CAN)', () => {
  const vin = 'WBA12345678901234';
  const h = [...Buffer.from(vin)].map(o.hex2);
  const can = '014\r0: 49 02 01 ' + h.slice(0, 3).join(' ') + '\r1: ' + h.slice(3, 10).join(' ') + '\r2: ' + h.slice(10).join(' ');
  assert.strictEqual(o.parseVin(can), vin);
  const old = ['49 02 01 00 00 00 ' + h[0], '49 02 02 ' + h.slice(1, 5).join(' '), '49 02 03 ' + h.slice(5, 9).join(' '), '49 02 04 ' + h.slice(9, 13).join(' '), '49 02 05 ' + h.slice(13).join(' ')].join('\r');
  assert.strictEqual(o.parseVin(old), vin);
});
t('voltage and protocol helpers', () => {
  assert.strictEqual(o.parseVoltage('12.6V'), 12.6);
  assert.strictEqual(o.isCanProtocol('A6'), true);
  assert.strictEqual(o.isCanProtocol('3'), false);
  assert.strictEqual(o.isCanProtocol('A5'), false);
});
t('DTC descriptions in both languages', () => {
  assert.ok(dtc.describe('P0420', 'en').includes('Catalyst'));
  assert.ok(/[؀-ۿ]/.test(dtc.describe('P0301', 'ar')));
  assert.ok(dtc.describe('P1999', 'en').includes('no local description'));
});

(async () => {
  const e = new o.Elm327(new SimTransport());
  const info = await e.init();
  assert.strictEqual(info.carConnected, true); assert.strictEqual(info.can, true);
  assert.ok(e.supported.includes(0x0C) && e.supported.includes(0x42));
  const rpm = await e.readPid(0x0C); assert.ok(rpm >= 800 && rpm <= 4200, 'rpm ' + rpm);
  assert.deepStrictEqual(await e.readDtcs(3), ['P0301', 'P0420']);
  assert.deepStrictEqual(await e.readDtcs(7), []);
  assert.deepStrictEqual(await e.readDtcs(0x0A), []);
  assert.strictEqual(await e.readVin(), 'SIMULATEDVIN00001');
  assert.strictEqual(await e.clearDtcs(), true);
  assert.deepStrictEqual(await e.readDtcs(3), []);
  n++; console.log('ok - end-to-end against simulated ELM327 (init, live, DTC read, VIN, clear)');
  // concurrent commands must not interleave
  const e2 = new o.Elm327(new SimTransport()); await e2.init();
  const res = await Promise.all([e2.readPid(0x0D), e2.readPid(0x0C), e2.readDtcs(3), e2.readPid(0x05)]);
  assert.ok(res[0] !== null && res[1] !== null && Array.isArray(res[2]) && Math.abs(res[3] - 88) <= 3);
  n++; console.log('ok - concurrent commands are queued');
  console.log('\n' + n + ' tests passed'); process.exit(0);
})().catch(err => { console.error('FAIL', err); process.exit(1); });

(async () => {
  const { SimTransport } = require('../src/simulator');
  const e = new o.Elm327(new SimTransport());
  const mods = await e.scanModules(() => {}, [0x7E0, 0x7E2, 0x7C0, 0x7C1]);
  assert.deepStrictEqual(mods.map(m => m.id), ['7E0', '7E2', '7C0']);
  assert.deepStrictEqual(mods[0].dtcs.map(d => d.code), ['P0301', 'P0420']);
  assert.ok(mods[2].error);
  const mf = await e.readMisfire(8);
  assert.strictEqual(mf.length, 8);
  assert.strictEqual(mf[1].tests[0].value, 7);
  console.log('ok - module scan + misfire (simulated)');
})().catch(err => { console.error('FAIL module scan', err); process.exit(1); });
