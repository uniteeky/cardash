'use strict';
// Connection logic for the serial (Bluetooth SPP) adapter: retries, auto port discovery, error classification.
const obd = require('./obd');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Returns one of: '121' | 'busy' | 'missing' | 'noreply' | 'noports' | 'other'
function classify(e) {
  if (e && ['noreply', 'noports'].includes(e.code)) return e.code;
  const m = String((e && e.message) || e);
  if (/\b121\b|semaphore/i.test(m)) return '121';
  if (/access denied|error code 5\b|in use|busy|permission/i.test(m)) return 'busy';
  if (/file not found|error code 2\b|cannot find|no such/i.test(m)) return 'missing';
  if (/timeout|no reply|abort|closed|not open/i.test(m)) return 'noreply';
  return 'other';
}

async function connectPort({ make, path, baud, retries = 3, delay = 1500, zTimeout, log = () => {} }) {
  let lastErr;
  for (let a = 1; a <= retries; a++) {
    const t = make(path, baud);
    try {
      await t.open();
    } catch (e) {
      lastErr = e;
      try { await t.close(); } catch (_) { /* ignore */ }
      log(`open ${path} (attempt ${a}/${retries}): ${e.message}`);
      if (classify(e) === '121' && a < retries) { await sleep(delay); continue; }
      throw e;
    }
    const elm = new obd.Elm327(t, { log, zTimeout });
    try {
      const info = await elm.init();
      info.port = path;
      return { elm, transport: t, info };
    } catch (e) {
      try { await t.close(); } catch (_) { /* ignore */ }
      const err = new Error(`no reply from the adapter on ${path} (${e.message})`);
      err.code = 'noreply';
      log(`${path}: ${err.message}`);
      throw err;
    }
  }
  throw lastErr;
}

async function autoConnect({ list, make, baud, zTimeout, retries = 2, delay = 1500, log = () => {} }) {
  const all = await list();
  let cands = all.filter(p => /bluetooth/i.test(p.label));
  if (!cands.length) cands = all;
  if (!cands.length) { const e = new Error('no COM ports found'); e.code = 'noports'; throw e; }
  const errors = [];
  for (const p of cands) {
    log(`trying ${p.path} (${p.label})`);
    try {
      return await connectPort({ make, path: p.path, baud, zTimeout, retries, delay, log });
    } catch (e) {
      errors.push({ path: p.path, code: classify(e), message: e.message });
    }
  }
  const pick = ['busy', '121', 'noreply', 'missing'].find(c => errors.some(x => x.code === c)) || 'other';
  const err = new Error(errors.map(x => x.path + ': ' + x.message).join(' | '));
  err.code = pick;
  throw err;
}

module.exports = { classify, connectPort, autoConnect };
