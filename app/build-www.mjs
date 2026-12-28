// Builds app/www from the web game one folder up: the same game.js, sounds and icons, with the page
// trimmed for a store app (no service worker, no install screen, no web fonts, no analytics) and
// native.js added for haptics, Game Center and the system share sheet.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, '..');
const out = join(here, 'www');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });

for (const f of ['game.js', 'favicon.png', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) {
  if (existsSync(join(web, f))) copyFileSync(join(web, f), join(out, f));
}
for (const f of readdirSync(join(web, 'assets'))) {
  if (/^pk-.*\.mp3$/.test(f)) copyFileSync(join(web, 'assets', f), join(out, 'assets', f));
}
copyFileSync(join(here, 'native.js'), join(out, 'native.js'));

let html = readFileSync(join(web, 'index.html'), 'utf8');
const cut = (re, what) => {
  if (!re.test(html)) throw new Error('index.html changed, could not remove: ' + what);
  html = html.replace(re, '');
};
cut(/<link rel="manifest"[^>]*>\n?/, 'manifest');
cut(/<script src="welcome\.js"><\/script>\n?/, 'welcome.js');
cut(/<link rel="preconnect"[^>]*>\n?/g, 'preconnect');
cut(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>\n?/, 'web fonts');
cut(/<script>window\.goatcounter[\s\S]*?<\/script>\n?/, 'analytics config');
cut(/<script data-goatcounter[^>]*><\/script>\n?/, 'analytics');
cut(/\s*if\('serviceWorker' in navigator[^\n]*\n/, 'service worker');
html = html.replace(/window\.PAKET_URL=[^;]*;/,
  "window.PAKET_URL='https://numan-ak.github.io/paket/'; /* shared links open the web version */ window.PAKET_APP=1;");
if (!/PAKET_APP=1/.test(html)) throw new Error('PAKET_URL line not found in index.html');
html = html.replace(/<script src="game\.js/, '<script src="native.js"></script>\n<script src="game.js');
writeFileSync(join(out, 'index.html'), html);

const kb = Math.round(readFileSync(join(out, 'game.js')).length / 1024);
console.log('www ready: game.js ' + kb + ' KB, ' + readdirSync(join(out, 'assets')).length + ' sounds');
