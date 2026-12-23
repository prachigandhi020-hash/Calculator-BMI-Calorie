import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const iconFiles = ['favicon-32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const configuredUrl = process.env.SITE_URL || (productionDomain ? `https://${productionDomain}` : '');
const preview = Boolean(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production');

function normalizeUrl(value) {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('SITE_URL must be an HTTPS website origin without a path, credentials, query or fragment.');
  }
  return url;
}

function escapeMarkup(value) {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]);
}

function replaceBlock(source, startMarker, endMarker, content) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  if (start === -1 || end === -1) throw new Error(`Missing build marker: ${startMarker}`);
  return source.slice(0, start + startMarker.length) + `\n${content}\n  ` + source.slice(end);
}

const siteUrl = normalizeUrl(configuredUrl);
if (process.env.VERCEL === '1' && !siteUrl) {
  throw new Error('Enable Vercel system environment variables or set SITE_URL to the final production URL.');
}

let html = await readFile(join(root, 'index.html'), 'utf8');
const metadata = [];
if (siteUrl) {
  const url = escapeMarkup(siteUrl.href);
  const image = escapeMarkup(new URL('assets/icon-512.png', siteUrl).href);
  metadata.push(
    `  <link rel="canonical" href="${url}">`,
    `  <meta property="og:url" content="${url}">`,
    `  <meta property="og:image" content="${image}">`,
    `  <meta name="twitter:image" content="${image}">`
  );

  const schemaStart = '<script id="site-schema" type="application/ld+json">';
  const start = html.indexOf(schemaStart) + schemaStart.length;
  const end = html.indexOf('</script>', start);
  if (start < schemaStart.length || end === -1) throw new Error('Missing site-schema JSON-LD block.');
  const schema = JSON.parse(html.slice(start, end));
  function resolveIds(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (key === '@id' && typeof child === 'string' && child.startsWith('#')) value[key] = new URL(child, siteUrl).href;
      else resolveIds(child);
    }
  }
  resolveIds(schema);
  for (const entity of schema['@graph']) {
    entity.url = entity['@type'] === 'WebApplication' ? new URL('#panel-interest', siteUrl).href : siteUrl.href;
    if (entity['@type'] === 'WebApplication') entity.image = new URL('assets/icon-512.png', siteUrl).href;
  }
  html = html.slice(0, start) + `\n${JSON.stringify(schema, null, 2)}\n  ` + html.slice(end);
}
html = replaceBlock(html, '<!-- deployment-metadata:start -->', '<!-- deployment-metadata:end -->', metadata.join('\n'));
if (preview) {
  html = html.replace('content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"', 'content="noindex, follow"');
}

await mkdir(join(output, 'assets'), { recursive: true });
for (const file of ['style.css', 'script.js', 'premium.js', 'favicon.ico', 'site.webmanifest', 'google6ef159484a9c560a.html']) {
  await copyFile(join(root, file), join(output, file));
}
for (const file of iconFiles) await copyFile(join(root, 'assets', file), join(output, 'assets', file));
await writeFile(join(output, 'index.html'), html);

let robots = await readFile(join(root, 'robots.txt'), 'utf8');
if (siteUrl && !preview) robots += `\nSitemap: ${new URL('sitemap.xml', siteUrl).href}\n`;
await writeFile(join(output, 'robots.txt'), robots);
if (siteUrl && !preview) {
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${escapeMarkup(siteUrl.href)}</loc></url>\n</urlset>\n`;
  await writeFile(join(output, 'sitemap.xml'), sitemap);
} else {
  await rm(join(output, 'sitemap.xml'), { force: true });
}
console.log(`Built dist/ (${preview ? 'preview: noindex' : 'production'}). ${siteUrl ? `SEO URL: ${siteUrl.href}` : 'Set SITE_URL when building for a live domain.'}`);
