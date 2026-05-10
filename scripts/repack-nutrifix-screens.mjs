/**
 * Re-embeds `patches/nutrifix-screens.js` into nutrifix.html manifest
 * (uuid 03a51d82-dce0-4627-8825-2fc1fb07c22b — PlanScreen, HomeScreen, etc.).
 *
 * Run after editing patches/nutrifix-screens.js:
 *   node scripts/repack-nutrifix-screens.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const HTML_PATH = path.join(ROOT, 'nutrifix.html');
const JS_PATH = path.join(ROOT, 'patches', 'nutrifix-screens.js');
const UUID = '03a51d82-dce0-4627-8825-2fc1fb07c22b';

const body = fs.readFileSync(JS_PATH, 'utf8');
const gz = zlib.gzipSync(Buffer.from(body, 'utf8'));

let html = fs.readFileSync(HTML_PATH, 'utf8');
const mm = html.match(/<script type="__bundler\/manifest">([\s\S]*?)<\/script>/);
if (!mm) throw new Error('Could not find __bundler/manifest in nutrifix.html');

const manifest = JSON.parse(mm[1].trim());
if (!manifest[UUID]) throw new Error(`Manifest missing asset ${UUID}`);

manifest[UUID] = {
  mime: 'application/javascript',
  compressed: true,
  data: gz.toString('base64'),
};

const newBlock = `<script type="__bundler/manifest">\n${JSON.stringify(manifest)}\n</script>`;
html = html.replace(/<script type="__bundler\/manifest">[\s\S]*?<\/script>/, newBlock);
fs.writeFileSync(HTML_PATH, html);

console.log(`Updated ${path.basename(HTML_PATH)} — asset ${UUID} (${body.length} bytes → gzip ${gz.length} bytes)`);
