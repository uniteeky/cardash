'use strict';
// Builds www/ for Capacitor: shared UI from ../src + the Android bridge bundle.
const fs = require('fs'), path = require('path');
const esbuild = require('esbuild');
const root = path.join(__dirname, '..'), src = path.join(root, '..', 'src'), www = path.join(root, 'www');
fs.rmSync(www, { recursive: true, force: true }); fs.mkdirSync(www, { recursive: true });
for (const f of ['app.js', 'style.css', 'car.webp']) fs.copyFileSync(path.join(src, f), path.join(www, f));
// bundled themes: seeded into the app on first run
const tdir = path.join(www, 'themes'); fs.mkdirSync(tdir, { recursive: true });
const tsrc = path.join(root, '..', 'themes'), names = fs.readdirSync(tsrc).filter(f => f.endsWith('.cardashtheme'));
for (const f of names) fs.copyFileSync(path.join(tsrc, f), path.join(tdir, f));
const stamp = require('crypto').createHash('md5').update(Buffer.concat(names.map(f => fs.readFileSync(path.join(tdir, f))))).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(tdir, 'index.json'), JSON.stringify({ stamp, names }));
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
// Same CSP, plus what the Capacitor WebView needs; bridge loads before app.js.
html = html.replace('<script src="app.js">', '<script src="bridge.js"></script><script src="app.js">');
html = html.replace("media-src 'self' blob: mediastream:;", "media-src 'self' blob: mediastream:; connect-src 'self' https://m.youtube.com;");
html = html.replace('</head>', '<style>button[data-tab="yt"]{display:none!important}</style>\n</head>');
html = html.replace('<head>', '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
fs.writeFileSync(path.join(www, 'index.html'), html);
esbuild.buildSync({
  entryPoints: [path.join(root, 'src', 'bridge.js')], bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(www, 'bridge.js'), minify: true,
  alias: { events: path.join(root, 'src', 'events-shim.js'), buffer: 'buffer', path: 'path-browserify', fs: path.join(root, 'src', 'empty.js'), zlib: path.join(root, 'src', 'empty.js') },
  inject: [path.join(root, 'src', 'buffer-inject.js')], define: { global: 'window' },
});
console.log('www built');
