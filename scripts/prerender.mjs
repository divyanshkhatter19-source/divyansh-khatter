/**
 * Turns the built app into finished HTML: content, meta tags and CSS all arrive in the
 * first response, so the page can be read before any JavaScript runs.
 */
import { readFile, rm, writeFile } from 'node:fs/promises';
import { render, site } from '../.ssr/entry-server.js';

const page = new URL('../dist/index.html', import.meta.url);
const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const title = escape(site.title);
const description = escape(site.description);
const image = `${site.url}/og.jpg`;

const head = `<title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${site.url}/" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${site.url}/" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Divyansh Khatter, beside a pink palace with five floating objects" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />`;

let html = await readFile(page, 'utf8');

const stylesheet = /<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/;
const [tag, href] = html.match(stylesheet) ?? [];
if (!tag) throw new Error('No stylesheet found in dist/index.html');
const css = await readFile(new URL(`../dist${href}`, import.meta.url), 'utf8');

// Functions as replacements, so a "$" in the content is never read as a pattern.
html = html
  .replace(tag, () => `<style>${css}</style>`)
  .replace('<!--head-->', () => head)
  .replace('<!--app-->', () => render());

if (html.includes('<!--head-->') || html.includes('<!--app-->')) throw new Error('Template was not filled');

await writeFile(page, html);
await rm(new URL('../.ssr', import.meta.url), { recursive: true });
console.log(`Pre-rendered index.html, ${(html.length / 1024).toFixed(1)} KB`);
