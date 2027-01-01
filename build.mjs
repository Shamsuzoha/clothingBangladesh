// Builds the website: node build.mjs
// Reads site/ and static/, writes public/. Needs nothing but Node.
// It stops with a plain message if a page has a broken link, a missing title and so on.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, cpSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SITE = join(ROOT, 'site');
const OUT = join(ROOT, 'public');
const URL_BASE = 'https://clothingbangladesh.com';
const INDEXNOW_KEY = '2b20d6c88de636b6968dbf74631a2acd';
const EMAIL = 'hello@clothingbangladesh.com';
const WHATSAPP = { url: 'https://wa.me/8801340004420', shown: '+880 1340 004420' };
const PHONE = WHATSAPP.shown.replace(/ /g, '');
const OWNER = 'Shams Uz Zoha Mohammod';
const LICENCE = '<a class="nb" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>'; // for the borrowed photos
const SOCIAL = {
  LinkedIn: 'https://www.linkedin.com/company/clothing-bangladesh/',
  Instagram: 'https://www.instagram.com/clothingbangladeshbd/',
  Facebook: 'https://www.facebook.com/profile.php?id=61595048361001',
};

const NAV = [
  ['/t-shirt-manufacturer-bangladesh/', 'T-shirts'],
  ['/hoodie-manufacturer-bangladesh/', 'Hoodies'],
  ['/private-label-clothing-bangladesh/', 'Private label'],
  ['/custom-merch-manufacturer/', 'Merch'],
  ['/landed-cost-calculator/', 'Cost calculator'],
  ['/guides/', 'Guides'],
  ['/about/', 'About'],
];
const FOOTER = {
  'What we make': [
    ['/t-shirt-manufacturer-bangladesh/', 'T-shirts'],
    ['/hoodie-manufacturer-bangladesh/', 'Hoodies and sweatshirts'],
    ['/private-label-clothing-bangladesh/', 'Private label clothing'],
    ['/custom-merch-manufacturer/', 'Custom merch'],
    ['/garment-sourcing-agent-bangladesh/', 'Garment sourcing agent'],
  ],
  'Guides and tools': [
    ['/landed-cost-calculator/', 'Landed cost calculator'],
    ['/guides/find-clothing-manufacturer-bangladesh/', 'Find a manufacturer'],
    ['/guides/clothing-manufacturing-cost-bangladesh/', 'Manufacturing costs'],
    ['/guides/import-duty-clothing-from-bangladesh/', 'Import duty'],
    ['/guides/clothing-moq-explained/', 'MOQ explained'],
    ['/guides/tech-pack-template/', 'Tech pack template'],
    ['/guides/gsm-chart/', 'GSM chart'],
  ],
  'Company': [
    ['/about/', 'About'],
    ['/contact/', 'Contact'],
    ['/privacy/', 'Privacy'],
  ],
};

const problems = [];
const read = (path) => readFileSync(join(SITE, path), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const slugify = (s) => plain(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const niceDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const write = (path, body) => { mkdirSync(dirname(join(OUT, path)), { recursive: true }); writeFileSync(join(OUT, path), body); };

// ---------- data shared by the pages and the calculators ----------
const data = JSON.parse(read('data.json'));
data.checkedNice = niceDate(data.checked);
for (const p of Object.values(data.products)) p.usTotal = +(p.us + data.us.extra).toFixed(1);
const photos = JSON.parse(read('photos.json'));
const values = { ...data, photos, whatsapp: WHATSAPP, social: SOCIAL, owner: OWNER, licence: LICENCE };
const assets = {};

function fill(html, page) {
  html = html.replace(/\{\{> ([\w./-]+)\}\}/g, (_, file) => read(file).trim());
  return html.replace(/\{\{([\w.-]+)\}\}/g, (whole, key) => {
    if (key === 'updated') return niceDate(page.updated);
    const value = key.split('.').reduce((o, k) => o?.[k], values);
    if (value === undefined) problems.push(`${page.file}: unknown value ${whole}`);
    return value;
  });
}

// <figure data-photo="name">Caption</figure> becomes the picture with its caption and credit.
// Add data-size="wide" where it's shown larger than half the page, and data-credit="below"
// where several photos share one credit line that you write yourself.
function addPhotos(html, page) {
  return html.replace(/<figure data-photo="([\w-]+)"( data-size="wide")?( data-credit="below")?>([\s\S]*?)<\/figure>/g, (_, name, wide, below, caption) => {
    const p = photos[name];
    const [small, large] = [640, 1200].map((w) => assets[`${name}-${w}.webp`]);
    if (!p || !small || !large) { problems.push(`${page.file}: no photo called ${name} (it needs a line in photos.json and two files in site/photos/)`); return ''; }
    const credit = [p.label, p.by && `Photo by <a href="${p.source}">${p.by}</a>, ${LICENCE}, cropped and made black and white.`].filter(Boolean).join(' ');
    return `<figure class="photo"><img src="${large}" srcset="${small} 640w, ${large} 1200w" sizes="(max-width: 56rem) calc(100vw - 2.5rem), ${wide ? 49 : 30}rem" width="1200" height="800" loading="lazy" decoding="async" alt="${esc(p.alt)}"><figcaption>${caption.trim()}${credit && !below ? `<small>${credit}</small>` : ''}</figcaption></figure>`;
  });
}

// ---------- pages ----------
function load(file) {
  const raw = read(`pages/${file}`);
  const [, head, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) || [];
  if (!head) throw new Error(`${file}: the page must start with its settings between two --- lines`);
  const page = Object.fromEntries(head.split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
  page.file = file;
  page.path = file === 'index.html' ? '/' : file === '404.html' ? '/404.html' : `/${file.replace(/(index)?\.html$/, '').replace(/\/$/, '')}/`;
  page.slug = page.path === '/' ? 'home' : page.path.replace(/^\/|\/$/g, '').replace(/\//g, '-');
  page.body = addPhotos(fill(body, page), page).replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, n, text) => `<h${n} id="${slugify(text)}">${text}</h${n}>`);
  return page;
}

function structuredData(page) {
  const url = URL_BASE + page.path;
  const org = { '@id': `${URL_BASE}/#organization` };
  const graph = [
    {
      '@type': 'Organization', '@id': org['@id'], name: 'Clothing Bangladesh', url: `${URL_BASE}/`, email: EMAIL, telephone: PHONE,
      logo: `${URL_BASE}/Favicon/favicon-512.png`, sameAs: Object.values(SOCIAL),
      description: 'Garment sourcing and production partner in Dhaka for small brands and creators, with orders from 50 pieces per design. Not a factory: orders are made by independently owned, vetted manufacturers in Bangladesh.',
      address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' },
      contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: EMAIL, telephone: PHONE, url: WHATSAPP.url },
      employee: { '@type': 'Person', '@id': `${URL_BASE}/about/#owner`, name: OWNER, url: `${URL_BASE}/about/`, sameAs: 'https://shamsuzoha.me/', worksFor: org },
    },
    { '@type': 'WebSite', '@id': `${URL_BASE}/#website`, name: 'Clothing Bangladesh', alternateName: 'clothingbangladesh.com', url: `${URL_BASE}/`, publisher: org, inLanguage: 'en' },
  ];
  const base = { '@id': `${url}#page`, url, name: page.title, description: page.description, inLanguage: 'en', isPartOf: { '@id': `${URL_BASE}/#website` }, dateModified: page.updated };
  if (page.type === 'guide') {
    graph.push({ ...base, '@type': 'Article', headline: page.h1, image: `${URL_BASE}/og/${existsSync(join(OUT, 'og', `${page.slug}.png`)) ? page.slug : 'home'}.png`, datePublished: page.published, author: org, publisher: org, mainEntityOfPage: url });
  } else {
    graph.push({ ...base, '@type': { about: 'AboutPage', contact: 'ContactPage', hub: 'CollectionPage' }[page.type] || 'WebPage' });
  }
  if (page.service) graph.push({ '@type': 'Service', '@id': `${url}#service`, name: page.service, serviceType: page.service, url, description: page.description, provider: org, areaServed: 'Worldwide' });
  if (page.trail.length > 1) {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: page.trail.map(([path, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: URL_BASE + path })) });
  }
  const faq = [...page.body.matchAll(/<details class="faq">\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)];
  if (faq.length) {
    graph.push({ '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: faq.map(([, q, a]) => ({ '@type': 'Question', name: plain(q), acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

function trail(page) {
  if (page.path === '/' || page.noindex) return [];
  const t = [['/', 'Home']];
  if (page.path.startsWith('/guides/') && page.path !== '/guides/') t.push(['/guides/', 'Guides']);
  t.push([page.path, page.crumb]);
  return t;
}

const here = (page, path) => (page.path === path ? ' aria-current="page"' : '');
const LOGO = '<svg viewBox="52 55 116 104" aria-hidden="true"><path d="M110 92v10M60 102h100l-50 48z" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="110" cy="78" r="14" fill="none" stroke="currentColor" stroke-width="8"/><circle class="dot" cx="110" cy="78" r="6"/></svg>';
const BRAND = `${LOGO}<span>Clothing <b>Bangladesh</b></span>`;

function article(page) {
  const toc = [...page.body.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map(([, id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('');
  return `<div class="wrap guide">
  <header class="guide-head">${crumbs(page)}
    <h1>${page.h1}</h1>
    <p class="lede">${page.lede}</p>
    <p class="byline">By Clothing Bangladesh, a sourcing partner in Dhaka. Last updated <time datetime="${page.updated}">${niceDate(page.updated)}</time>.</p>
  </header>
  <nav class="toc" aria-label="On this page"><p>On this page</p><ol>${toc}</ol></nav>
  <article class="prose">${page.body}</article>
</div>${fill(read('partials/cta.html'), page)}`;
}
const crumbs = (page) => page.trail.length < 2 ? '' : `<nav class="crumbs" aria-label="Breadcrumb"><ol>${page.trail.map(([p, n], i, a) => `<li>${i === a.length - 1 ? `<span aria-current="page">${n}</span>` : `<a href="${p}">${n}</a>`}</li>`).join('')}</ol></nav>`;

function render(page, assets) {
  const url = URL_BASE + page.path;
  const image = `${URL_BASE}/og/${existsSync(join(OUT, 'og', `${page.slug}.png`)) ? page.slug : 'home'}.png`;
  const main = page.type === 'guide' ? article(page) : page.body.replace('{crumbs}', crumbs(page));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
${page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">\n<meta name="robots" content="max-image-preview:large">`}
<meta name="google-site-verification" content="vNUshTFM44z8gD7AnN_BXl2gSWiH2yjhVaGwzLRh04g">
<meta name="msvalidate.01" content="68627DAEE3661AE97D2CC98CA82AB92C">
<meta property="og:type" content="${page.type === 'guide' ? 'article' : 'website'}">
<meta property="og:site_name" content="Clothing Bangladesh">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${page.theme === 'paper' ? '#f2ede2' : '#0c0b09'}">
<link rel="preload" href="/fonts/big-shoulders-v4-latin-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/ibm-plex-sans-v23-latin-regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets['site.css']}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/Favicon/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/Favicon/apple-touch-icon.png">
<link rel="manifest" href="/Favicon/site.webmanifest">
<script src="${assets['site.js']}" defer></script>
${page.scripts ? `<script src="${assets[page.scripts]}" defer></script>\n` : ''}<script type="application/ld+json">${structuredData(page)}</script>
</head>
<body${page.theme === 'paper' ? ' class="paper"' : ''}>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
  <a class="brand" href="/"${here(page, '/')}>${BRAND}</a>
  <button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" aria-label="Main">${NAV.map(([p, n]) => `<a href="${p}"${here(page, p)}>${n}</a>`).join('')}<a class="btn" href="/contact/"${here(page, '/contact/')}>Get a quote</a></nav>
</div></header>
<main id="main">
${main}
</main>
<footer class="foot"><div class="wrap">
  <div class="foot-about"><a class="brand" href="/">${BRAND}</a>
    <p>Sourcing, sampling and production for clothing brands and merch drops, through vetted manufacturers in Bangladesh.</p>
    <p><a href="mailto:${EMAIL}">${EMAIL}</a><br>WhatsApp <a class="nb" href="${WHATSAPP.url}">${WHATSAPP.shown}</a><br>Dhaka, Bangladesh</p>
    <p>${Object.entries(SOCIAL).map(([name, url]) => `<a href="${url}" rel="me">${name}</a>`).join(' &nbsp; ')}</p></div>
  ${Object.entries(FOOTER).map(([h, links]) => `<nav aria-label="${h}"><h2>${h}</h2><ul>${links.map(([p, n]) => `<li><a href="${p}">${n}</a></li>`).join('')}</ul></nav>`).join('\n  ')}
  <p class="legal">© ${data.checked.slice(0, 4)} Clothing Bangladesh. We are a sourcing and production partner. We do not own or run factories: every order is made by an independently owned, vetted manufacturer in Bangladesh.</p>
</div></footer>
</body>
</html>
`;
}

// ---------- checks ----------
function check(pages) {
  const byPath = new Map(pages.map((p) => [p.path, p]));
  const seen = { title: new Map(), description: new Map() };
  for (const p of pages) {
    const say = (m) => problems.push(`${p.file}: ${m}`);
    const html = p.html;
    if (!p.title || p.title.length > 65) say(`title is ${p.title?.length || 0} characters (keep it to 65 or fewer)`);
    if (!p.noindex && !(p.description?.length >= 70 && p.description.length <= 165)) say(`description is ${p.description?.length || 0} characters (aim for 70 to 165)`);
    for (const k of ['title', 'description']) { if (seen[k].has(p[k])) say(`same ${k} as ${seen[k].get(p[k])}`); seen[k].set(p[k], p.file); }
    if (!/^\d{4}-\d\d-\d\d$/.test(p.updated || '')) say('needs "updated: YYYY-MM-DD"');
    if (p.type === 'guide' && (!p.h1 || !p.lede || !p.published)) say('guides need h1, lede and published');
    if (p.path !== '/' && !p.noindex && !p.crumb) say('needs a "crumb" (its short name)');
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
    if (levels.filter((n) => n === 1).length !== 1) say('needs exactly one h1');
    levels.forEach((n, i) => { if (i && n > levels[i - 1] + 1) say(`heading jumps from h${levels[i - 1]} to h${n}`); });
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    ids.filter((id, i) => ids.indexOf(id) !== i).forEach((id) => say(`id "${id}" is used twice`));
    if (/\{\{|\{crumbs\}/.test(html)) say('has an unfilled {{placeholder}}');
    for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
      const [path, hash] = href.split('#');
      const target = path ? byPath.get(path) : p;
      if (!target && !existsSync(join(OUT, path))) say(`broken link ${href}`);
      else if (!target && !/\.\w+$/.test(path)) say(`link ${href} should end with /`);
      else if (hash && target && !target.html.includes(`id="${hash}"`) && !(path === '/contact/')) say(`link ${href} points to a missing section`);
    }
    for (const [img] of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(img)) say('has an image without alt text');
    for (const [name, photo] of Object.entries(photos)) if (photo.source && html.includes(assets[`${name}-1200.webp`]) && !(html.includes(photo.source) && html.includes(LICENCE))) say(`shows the photo ${name} without its credit and licence`);
    if (!p.noindex && !existsSync(join(OUT, 'og', `${p.slug}.png`))) console.warn(`note: no share image yet for ${p.path} (og/${p.slug}.png)`);
  }
  for (const p of pages) {
    if (p.path === '/' || p.noindex) continue;
    if (!pages.some((q) => q !== p && q.body.includes(`href="${p.path}`))) problems.push(`${p.file}: no other page links to it in its text`);
  }
}

// ---------- run ----------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'static'), OUT, { recursive: true });

for (const dir of ['css', 'js']) {
  for (const file of readdirSync(join(SITE, dir))) {
    let text = read(`${dir}/${file}`).replace('__DATA__', () => JSON.stringify(data));
    if (dir === 'css') text = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/:\s+/g, ':');
    const [name, ext] = file.split('.');
    assets[file] = `/assets/${name}.${createHash('sha256').update(text).digest('hex').slice(0, 8)}.${ext}`;
    write(assets[file], text);
  }
}

for (const file of readdirSync(join(SITE, 'photos'))) {
  const bytes = readFileSync(join(SITE, 'photos', file));
  assets[file] = `/assets/${file.replace(/\.(\w+)$/, `.${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.$1`)}`;
  write(assets[file], bytes);
}

const files = readdirSync(join(SITE, 'pages'), { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
const pages = files.map(load);
// Keep "T-shirt" on one line in headings.
const tidy = (html) => html.replace(/<h[1-3][\s>][\s\S]*?<\/h[1-3]>/g, (h) => h.replace(/T-shirts?/g, '<span class="nb">$&</span>'));
for (const p of pages) { p.trail = trail(p); p.html = tidy(render(p, assets)); write(p.path.endsWith('/') ? `${p.path}index.html` : p.path, p.html); }

const listed = pages.filter((p) => !p.noindex).sort((a, b) => a.path.localeCompare(b.path));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((p) => `  <url><loc>${URL_BASE}${p.path}</loc><lastmod>${p.updated}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);

check(pages);
if (problems.length) { console.error(`\nNot built. Fix these first:\n- ${problems.join('\n- ')}\n`); process.exit(1); }
console.log(`Built ${pages.length} pages into public/`);
