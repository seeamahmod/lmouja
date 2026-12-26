// Tiny static site builder: partials + macros -> dist/. No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');
const SITE = 'https://lmouja.vercel.app';

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'public'), OUT, { recursive: true });

const partials = Object.fromEntries(
  fs.readdirSync(path.join(SRC, 'partials')).map((f) => [f.replace('.html', ''), fs.readFileSync(path.join(SRC, 'partials', f), 'utf8')])
);

const icon = (name, cls = '') => `<svg class="icon${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#${name}"></use></svg>`;

const IMG = {
  'hero-wave': [1536, 864], 'hero-surfer': [1536, 1024], 'hero-card': [1792, 768],
  'lesson-first-waves': [1280, 960], 'lesson-green-water': [1280, 960], 'lesson-point-week': [1280, 960],
  'lesson-little-tide': [1280, 960], 'lesson-line-up': [1280, 960], 'lesson-slow-swell': [1280, 960], 'lesson-paddle-power': [1280, 960], 'lesson-first-barrel': [1280, 960],
  'why-coach': [960, 1280], 'day-yoga': [1280, 960], 'day-morning': [1280, 960], 'day-tagine': [1280, 960], 'day-sunset': [1280, 960],
  'coach-youssef': [960, 1280], 'coach-salma': [960, 1280], 'coach-ilyas': [960, 1280],
  'coach-nadia': [960, 1280], 'coach-adam': [960, 1280], 'coach-hamza': [960, 1280], 'coach-brahim': [960, 1280], 'coach-lina': [960, 1280], 'cta-sunset': [1792, 768],
};

function macros(html) {
  return html
    .replace(/\{\{icon ([\w-]+)(?: ([\w- ]+))?\}\}/g, (_, n, c) => icon(n, c))
    .replace(/\{\{btn ([^|}]+)\|([^|}]+)(?:\|([^}]*))?\}\}/g, (_, href, label, variant = '') =>
      `<a class="btn ${variant}" href="${href}"><span class="btn__label"><span>${label}</span><span aria-hidden="true">${label}</span></span><span class="btn__dot">${icon('arrow-up-right')}</span></a>`)
    .replace(/\{\{img ([\w-]+)\|([^|}]*)\|([^|}]*)(?:\|([^|}]*))?(?:\|([^}]*))?\}\}/g, (_, name, alt, sizes, loading, attrs = '') => {
      const [w, h] = IMG[name] || [1600, 1200];
      const eager = loading === 'eager';
      const big = Math.min(w, 1600); const bh = Math.round((h * big) / w);
      return `<img src="/assets/img/${name}.webp" srcset="/assets/img/${name}-sm.webp 800w, /assets/img/${name}.webp ${big}w" sizes="${sizes || '100vw'}" width="${big}" height="${bh}" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" ${attrs}>`;
    });
}

const pages = fs.readdirSync(path.join(SRC, 'pages')).filter((f) => f.endsWith('.html'));
for (const file of pages) {
  let body = fs.readFileSync(path.join(SRC, 'pages', file), 'utf8');
  const m = body.match(/^<!--meta (\{[\s\S]*?\}) -->\s*/);
  const meta = m ? JSON.parse(m[1]) : {};
  if (m) body = body.slice(m[0].length);
  const slug = file.replace('.html', '');
  const url = slug === 'index' ? `${SITE}/` : `${SITE}/${slug}`;
  let html = partials.layout
    .replace('{{> nav}}', partials.nav)
    .replace('{{> footer}}', partials.footer)
    .replace('{{content}}', body.replace(/\{\{> (\w+)\}\}/g, (_, p) => partials[p] || ''));
  html = html
    .replaceAll('{{title}}', meta.title || 'Lmouja')
    .replaceAll('{{desc}}', meta.desc || '')
    .replaceAll('{{url}}', url);
  if (meta.active) html = html.replaceAll(`data-nav="${meta.active}"`, 'aria-current="page"');
  html = html.replace(/ data-nav="[\w-]+"/g, '');
  html = macros(html);
  // cache-bust long-cached assets
  for (const a of ['/assets/css/site.css', '/assets/js/site.js', '/assets/icons.svg']) {
    const v = crypto.createHash('sha1').update(fs.readFileSync(path.join(OUT, a))).digest('hex').slice(0, 10);
    html = html.replaceAll(`${a}"`, `${a}?v=${v}"`).replaceAll(`${a}#`, `${a}?v=${v}#`);
  }
  fs.writeFileSync(path.join(OUT, file), html);
}

// sitemap + robots
const urls = pages.filter((p) => p !== '404.html').map((p) => (p === 'index.html' ? `${SITE}/` : `${SITE}/${p.replace('.html', '')}`));
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Built ${pages.length} pages -> dist/`);
