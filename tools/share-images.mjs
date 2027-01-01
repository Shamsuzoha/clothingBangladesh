// Makes the picture shown when a page is shared (static/og/*.png).
// Run after adding a page or changing a headline: node build.mjs && node tools/share-images.mjs
// Needs Google Chrome. Set CHROME=/path/to/chrome if it isn't found.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || 'google-chrome';
const DRAWING = { home: 'hoodie', hoodie: 'hoodie', 't-shirt': 'tee', private: 'label', custom: 'merch', garment: 'map', landed: 'map', about: 'map', contact: 'hoodie', privacy: 'label', 'guides-clothing-moq': 'hoodie', 'guides-gsm': 'tee', 'guides-tech': 'tee', 'guides-clothing-man': 'tee', guides: 'map' };
const only = process.argv.slice(2);
const run = promisify(execFile);

const css = readFileSync(join(ROOT, 'site/css/site.css'), 'utf8').replaceAll('url(/fonts/', `url(file://${ROOT}/static/fonts/`);
const tmp = mkdtempSync(join(tmpdir(), 'share-'));
async function make(file) {
  const slug = file === 'index.html' ? 'home' : file.replace(/\/?(index)?\.html$/, '').replace(/\//g, '-');
  if (only.length && !only.includes(slug)) return;
  const raw = readFileSync(join(ROOT, 'site/pages', file), 'utf8');
  const h1 = (raw.match(/^h1: (.*)$/m)?.[1] || raw.match(/<h1>([\s\S]*?)<\/h1>/)[1]).replace(/<span[\s\S]*?<\/span>/, '').trim();
  const name = DRAWING[Object.keys(DRAWING).filter((k) => slug.startsWith(k)).sort((a, b) => b.length - a.length)[0]] || 'hoodie';
  const drawing = readFileSync(join(ROOT, 'site/drawings', `${name}${name === 'map' ? '' : '-plain'}.svg`), 'utf8');
  const html = `<!doctype html><meta charset="utf-8"><style>${css}
html,body{width:1200px;height:630px;overflow:hidden}body{display:grid;grid-template-columns:640px 1fr;gap:40px;padding:56px 50px 48px 64px;align-items:center}
h1{font-size:${h1.length > 44 ? 76 : 92}px;line-height:.98}.brand{font-size:30px;position:absolute;left:64px;bottom:44px}.left{padding-bottom:70px}.brand svg{width:42px}svg.flat,svg.map{width:auto;max-width:100%;height:auto;max-height:526px;margin:auto}svg.flat{width:100%}.flat-line{stroke-width:3}.flat-stitch{stroke-width:2.2}</style>
<body class="${/^theme: paper$/m.test(raw) ? 'paper' : ''}"><div class="left"><h1>${h1}</h1></div>${drawing}
<p class="brand"><svg viewBox="52 55 116 104"><path d="M110 92v10M60 102h100l-50 48z" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="110" cy="78" r="14" fill="none" stroke="currentColor" stroke-width="8"/><circle class="dot" cx="110" cy="78" r="6"/></svg><span>Clothing <b>Bangladesh</b></span></p></body>`;
  writeFileSync(join(tmp, `${slug}.html`), html);
  await run(CHROME, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--allow-file-access-from-files', `--user-data-dir=${join(tmp, slug)}`, '--window-size=1200,630', `--screenshot=${join(ROOT, 'static/og', `${slug}.png`)}`, `file://${join(tmp, `${slug}.html`)}`], { timeout: 60000 });
  console.log(slug);
}

// Four at a time.
const queue = readdirSync(join(ROOT, 'site/pages'), { recursive: true }).map(String).filter((f) => f.endsWith('.html') && f !== '404.html');
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await make(queue.shift()); }));
rmSync(tmp, { recursive: true, force: true });
