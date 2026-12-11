'use strict';
const assert = require('assert');
const { EventEmitter } = require('events');
const { classify, connectPort, autoConnect } = require('../src/connect');
const { SimTransport } = require('../src/simulator');
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('ok -', name); };

const err121 = () => new Error('Opening COM12: Unknown error code 121');
// factory of fake serial transports keyed by path; behaviour per path
function factory(spec, calls) {
  return (path) => {
    calls.push(path);
    const b = spec[path];
    if (b.kind === 'sim') {
      const s = new SimTransport();
      const left = b.fail121 || 0; let used = b.used || (b.used = { n: 0 });
      s.open = async () => { if (used.n++ < left) throw err121(); };
      return s;
    }
    if (b.kind === 'silent') { // opens fine, adapter never answers (Incoming port)
      const e = new EventEmitter(); e.open = async () => {}; e.write = () => {}; e.close = async () => {}; return e;
    }
    if (b.kind === 'busy') { const e = new EventEmitter(); e.open = async () => { throw new Error('Opening COM3: Access denied'); }; e.close = async () => {}; return e; }
    if (b.kind === 'always121') { const e = new EventEmitter(); e.open = async () => { throw err121(); }; e.close = async () => {}; return e; }
    if (b.kind === 'abortWrite') { // opens, then Windows aborts the first write (the real-world crash)
      const e = new EventEmitter(); e.open = async () => {}; e.close = async () => {};
      e.write = () => setTimeout(() => e.emit('error', new Error('Writing to COM port (GetOverlappedResult): Operation aborted')), 5); return e;
    }
    throw new Error('bad spec');
  };
}
const quiet = { delay: 5, zTimeout: 80 };

(async () => {
  await t('classify error texts', () => {
    assert.strictEqual(classify(err121()), '121');
    assert.strictEqual(classify(new Error('Opening COM3: Access denied')), 'busy');
    assert.strictEqual(classify(new Error('Opening COM9: File not found')), 'missing');
    assert.strictEqual(classify(new Error('timeout: ATZ')), 'noreply');
    assert.strictEqual(classify(new Error('boom')), 'other');
  });
  await t('error 121 is retried and then succeeds', async () => {
    const calls = []; const spec = { COM12: { kind: 'sim', fail121: 2 } };
    const r = await connectPort({ make: factory(spec, calls), path: 'COM12', baud: 38400, retries: 3, ...quiet });
    assert.strictEqual(r.info.carConnected, true); assert.strictEqual(r.info.port, 'COM12'); assert.strictEqual(calls.length, 3);
  });
  await t('error 121 gives up after the retries', async () => {
    const calls = [];
    await assert.rejects(() => connectPort({ make: factory({ COM12: { kind: 'always121' } }, calls), path: 'COM12', retries: 3, ...quiet }), e => classify(e) === '121');
    assert.strictEqual(calls.length, 3);
  });
  await t('silent (incoming) port is reported as noreply', async () => {
    await assert.rejects(() => connectPort({ make: factory({ COM11: { kind: 'silent' } }, []), path: 'COM11', ...quiet }), e => e.code === 'noreply');
  });
  await t('auto mode skips the silent port and connects through the working one', async () => {
    const calls = []; const spec = { COM11: { kind: 'silent' }, COM12: { kind: 'sim', fail121: 1 }, COM4: { kind: 'sim' } };
    const list = async () => [
      { path: 'COM4', label: 'Communications Port (COM4)' },
      { path: 'COM11', label: 'Standard Serial over Bluetooth link (COM11)' },
      { path: 'COM12', label: 'Standard Serial over Bluetooth link (COM12)' }];
    const r = await autoConnect({ list, make: factory(spec, calls), baud: 38400, ...quiet });
    assert.strictEqual(r.info.port, 'COM12'); assert.ok(!calls.includes('COM4'), 'non-Bluetooth port must not be tried');
  });
  await t('write aborted on one port does not crash and auto moves on to the next port', async () => {
    const spec = { COM11: { kind: 'abortWrite' }, COM12: { kind: 'sim' } };
    const list = async () => [{ path: 'COM11', label: 'Bluetooth link (COM11)' }, { path: 'COM12', label: 'Bluetooth link (COM12)' }];
    const r = await autoConnect({ list, make: factory(spec, []), ...quiet });
    assert.strictEqual(r.info.port, 'COM12');
    await assert.rejects(() => connectPort({ make: factory({ COM11: { kind: 'abortWrite' } }, []), path: 'COM11', ...quiet }), e => e.code === 'noreply' && /aborted/.test(e.message));
  });
  await t('auto mode reports the most useful error when every port fails', async () => {
    const spec = { COM3: { kind: 'busy' }, COM5: { kind: 'always121' } };
    const list = async () => [{ path: 'COM3', label: 'Bluetooth link (COM3)' }, { path: 'COM5', label: 'Bluetooth link (COM5)' }];
    await assert.rejects(() => autoConnect({ list, make: factory(spec, []), ...quiet }), e => e.code === 'busy');
  });
  await t('auto mode with no ports', async () => {
    await assert.rejects(() => autoConnect({ list: async () => [], make: () => { throw new Error('x'); } }), e => e.code === 'noports');
  });
  console.log('\n' + n + ' connection tests passed'); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
