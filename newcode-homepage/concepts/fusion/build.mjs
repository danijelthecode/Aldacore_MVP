// Assembles concepts/fusion/parts/NN-*.{html,css,js} into index.html, style.css, app.js (pack-concept.mjs format).
//   node concepts/fusion/build.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname;
const parts = readdirSync(dir + 'parts').filter(f => /^\d\d-.*\.html$/.test(f)).sort().map(f => f.slice(0, -5));
const read = (n, ext) => existsSync(`${dir}parts/${n}.${ext}`) ? readFileSync(`${dir}parts/${n}.${ext}`, 'utf8') : '';
const base = readFileSync(dir + '../../css/styles.css', 'utf8').replaceAll('../assets/', '../../assets/')
  /* The fusion has its own spread header (parts/01-top.css): drop the shared stylesheet's pill header, menus and mobile sheet. */
  .replace(/\/\* ---------- Header: one floating pill[\s\S]*?(?=\/\* ---------- Plates)/, '');
writeFileSync(dir + 'style.css', [base, read('00-base', 'css'), ...parts.map(p => `/* ===== ${p} ===== */\n` + read(p, 'css'))].join('\n'));
writeFileSync(dir + 'app.js', [read('00-base', 'js'), ...parts.map(p => `/* ===== ${p} ===== */\n;(function(){\n${read(p, 'js')}\n})();`)].join('\n'));
const shell = readFileSync(dir + 'shell.html', 'utf8');
writeFileSync(dir + 'index.html', shell.replace('<!--PARTS-->', parts.map(p => `<!-- ===== ${p} ===== -->\n` + read(p, 'html')).join('\n')));
console.log('built', parts.join(', '));
