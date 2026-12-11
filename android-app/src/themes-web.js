'use strict';
// Theme import on Android: same validator as the desktop app (src/themes.js), storage in the app's private data folder.
const T = require('../../src/themes');
const { inflateSync } = require('fflate');
const { Filesystem, Directory, Encoding } = require('@capacitor/filesystem');
const DIR = 'themes';

async function ensure() { try { await Filesystem.mkdir({ path: DIR, directory: Directory.Data, recursive: true }); } catch (e) { /* exists */ } }
const fileOf = id => DIR + '/' + id + '.json';
const toManifest = t => ({ id: t.id, name: t.name, nameAr: t.nameAr, version: t.version, layout: t.layout, stylesheet: t.stylesheet, carImage: t.carImage ? 'assets/car' : null });

function pickFile() {
  return new Promise(resolve => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = '.cardashtheme,.zip,application/zip,application/octet-stream'; i.style.display = 'none';
    i.onchange = () => { const f = i.files && i.files[0]; i.remove(); resolve(f || null); };
    i.addEventListener('cancel', () => { i.remove(); resolve(null); });
    document.body.appendChild(i); i.click();
  });
}

async function seed() {
  try {
    const idx = await (await fetch('themes/index.json')).json();
    const names = idx.names || idx;
    if (localStorage.getItem('cardash_seeded') === String(idx.stamp)) return;
    for (const n of names) {
      const buf = Buffer.from(await (await fetch('themes/' + encodeURIComponent(n))).arrayBuffer());
      const theme = T.build(T.readZip(buf, T.LIMITS, raw => inflateSync(new Uint8Array(raw))));
      await Filesystem.writeFile({ path: fileOf(theme.id), directory: Directory.Data, encoding: Encoding.UTF8, data: JSON.stringify(theme) });
    }
    localStorage.setItem('cardash_seeded', String(idx.stamp));
  } catch (e) { /* bundled themes are optional */ }
}

module.exports = {
  async list() {
    await ensure(); await seed();
    try {
      const r = await Filesystem.readdir({ path: DIR, directory: Directory.Data });
      const out = [];
      for (const f of r.files) {
        if (!/\.json$/.test(f.name)) continue;
        try { const j = JSON.parse((await Filesystem.readFile({ path: DIR + '/' + f.name, directory: Directory.Data, encoding: Encoding.UTF8 })).data); out.push(toManifest(j)); } catch (e) { /* skip */ }
      }
      return out.sort((a, b) => a.name.localeCompare(b.name));
    } catch (e) { return []; }
  },
  async get(id) {
    try {
      if (!T.ID_RE.test(id || '')) throw new Error('bad id');
      const j = JSON.parse((await Filesystem.readFile({ path: fileOf(id), directory: Directory.Data, encoding: Encoding.UTF8 })).data);
      return { ok: true, theme: j };
    } catch (e) { return { ok: false, error: String(e.message || e) }; }
  },
  async remove(id) {
    try { if (!T.ID_RE.test(id || '')) return false; await Filesystem.deleteFile({ path: fileOf(id), directory: Directory.Data }); return true; } catch (e) { return false; }
  },
  async importFile() {
    const f = await pickFile();
    if (!f) return { canceled: true };
    try {
      if (f.size > T.LIMITS.pack) throw new Error('الحزمة كبيرة جدًا');
      const buf = Buffer.from(await f.arrayBuffer());
      const files = T.readZip(buf, T.LIMITS, raw => inflateSync(new Uint8Array(raw)));
      const theme = T.build(files);
      await ensure();
      let existed = true;
      try { await Filesystem.stat({ path: fileOf(theme.id), directory: Directory.Data }); } catch (e) { existed = false; }
      await Filesystem.writeFile({ path: fileOf(theme.id), directory: Directory.Data, encoding: Encoding.UTF8, data: JSON.stringify(theme) });
      return { ok: true, theme: { ...toManifest(theme), updated: existed } };
    } catch (e) { return { ok: false, error: String(e.message || e) }; }
  },
};
