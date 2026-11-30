// Downloads the card images (primary + hover) of a few products per collection that the
// saved reference site linked to the live CDN instead of mirroring.
// Usage: node tools/extract/fetch-sample-images.mjs [perCollection=5]
// Then: node tools/extract/run.mjs  (maps the new files)  and reseed the API.
import fs from 'node:fs';
import path from 'node:path';
import { PUBLIC_CDN_SHOP, DATA_OUT_DIR, loadHtml, resolveLocalImage } from './lib/utils.mjs';

const PER_COLLECTION = Number(process.argv[2] ?? 5);
const WIDTH = 1000; // Shopify CDN resize; plenty for 818px cards and the product gallery
const CONCURRENCY = 4;
const ALLOWED_HOST = 'shaghafhome.com';

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(DATA_OUT_DIR, file), 'utf8'));
const collections = readJson('collections.json');
const products = new Map(readJson('products.json').map((p) => [p.handle, p]));

/** handle -> remote image URLs from the collection page's product cards */
function cardImages(collectionHandle) {
  const $ = loadHtml(`collections/${collectionHandle}/index.html`);
  const byHandle = new Map();
  if (!$) return byHandle;
  $('product-card[handle]').each((_, card) => {
    const urls = [];
    $(card).find('.product-card__figure img').each((__, img) => {
      const src = $(img).attr('src');
      if (src && !urls.includes(src)) urls.push(src);
    });
    byHandle.set($(card).attr('handle'), urls);
  });
  return byHandle;
}

const picked = new Set();
const downloads = new Map(); // remote URL -> local file
for (const collection of collections) {
  const images = cardImages(collection.handle);
  let count = 0;
  for (const handle of collection.product_handles ?? []) {
    if (count >= PER_COLLECTION) break;
    const product = products.get(handle);
    if (!product || product.images?.length > 0 || picked.has(handle)) continue;
    const urls = (images.get(handle) ?? []).filter((u) => {
      try { return new URL(u).hostname === ALLOWED_HOST && new URL(u).pathname.startsWith('/cdn/shop/'); }
      catch { return false; }
    });
    if (urls.length === 0 || urls.some((u) => resolveLocalImage(u))) continue;
    picked.add(handle);
    count++;
    for (const u of urls) {
      const url = new URL(u);
      const local = path.join(PUBLIC_CDN_SHOP, ...url.pathname.replace('/cdn/shop/', '').split('/'));
      url.searchParams.set('width', String(WIDTH));
      downloads.set(url.toString(), local);
    }
  }
}

console.log(`products: ${picked.size}, files: ${downloads.size}`);
let done = 0, failed = 0, bytes = 0;
const queue = [...downloads.entries()];
async function worker() {
  while (queue.length) {
    const [url, file] = queue.shift();
    if (fs.existsSync(file)) { done++; continue; }
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (asset mirror)' } });
      const type = res.headers.get('content-type') ?? '';
      if (!res.ok || !type.startsWith('image/')) throw new Error(`${res.status} ${type}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, buf);
      bytes += buf.length;
      done++;
    } catch (err) {
      failed++;
      console.error(`failed ${url}: ${err.message}`);
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.log(`downloaded ${done}, failed ${failed}, ${(bytes / 1048576).toFixed(1)} MB`);
