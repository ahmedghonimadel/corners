import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '../../..');
export const WEBSITE_DIR = process.env.WEBSITE_DIR || path.resolve(REPO_ROOT, '../website');
export const PUBLIC_CDN_SHOP = path.resolve(REPO_ROOT, 'web/public/cdn/shop');
export const DATA_OUT_DIR = path.resolve(REPO_ROOT, 'api/database/data');

/**
 * Build an index of all local asset files under web/public/cdn/shop.
 */
export function buildLocalCdnIndex() {
  const exactPaths = new Set();
  const byFilename = new Map();
  const byLowerFilename = new Map();
  const subdirs = ['products', 'files', 'collections', 'articles'];

  for (const sub of subdirs) {
    const dir = path.join(PUBLIC_CDN_SHOP, sub);
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      const fullPath = path.join(dir, entry);
      if (!fs.statSync(fullPath).isFile()) continue;
      const rootPath = `/cdn/shop/${sub}/${entry}`;
      exactPaths.add(rootPath);
      if (!byFilename.has(entry)) {
        byFilename.set(entry, rootPath);
      }
      const lower = entry.toLowerCase();
      if (!byLowerFilename.has(lower)) {
        byLowerFilename.set(lower, rootPath);
      }
    }
  }

  return { exactPaths, byFilename, byLowerFilename };
}

const cdnIndex = buildLocalCdnIndex();

/**
 * Map a relative or remote image URL to a local /cdn/shop/... file if it exists.
 * Never returns https://shaghafhome.com or https://cdn.shopify.com URLs.
 */
export function resolveLocalImage(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let cleaned = rawUrl.trim().split('?')[0].split('#')[0];
  if (!cleaned || cleaned.startsWith('data:')) return null;

  // Strip relative ../ prefixes and known Shopify/storefront domains
  cleaned = cleaned
    .replace(/^(\.\.\/)+/g, '')
    .replace(/^https?:\/\/shaghafhome\.com/i, '')
    .replace(/^https?:\/\/cdn\.shopify\.com\/s\/files\/\d+\/\d+\/\d+\/\d+\//i, '/cdn/shop/');

  if (cleaned.startsWith('cdn/')) {
    cleaned = '/' + cleaned;
  }

  if (cdnIndex.exactPaths.has(cleaned)) {
    return cleaned;
  }

  // Strip Shopify thumbnail size suffix like _86x86 or _172x172 before extension
  const baseName = path.posix.basename(cleaned).replace(/_\d+x\d+(?=\.[a-z0-9]+$)/i, '');
  if (cdnIndex.byFilename.has(baseName)) {
    return cdnIndex.byFilename.get(baseName);
  }
  const lower = baseName.toLowerCase();
  if (cdnIndex.byLowerFilename.has(lower)) {
    return cdnIndex.byLowerFilename.get(lower);
  }

  return null;
}

/**
 * Load an HTML file from WEBSITE_DIR and return a Cheerio root.
 */
export function loadHtml(relPath) {
  const fullPath = path.join(WEBSITE_DIR, relPath);
  if (!fs.existsSync(fullPath)) return null;
  const html = fs.readFileSync(fullPath, 'utf8');
  return cheerio.load(html);
}

/**
 * Clean extracted text: strip leftover <tc> wrapper tags and collapse whitespace.
 */
export function cleanText(value) {
  if (!value || typeof value !== 'string') return '';
  return value
    .replace(/<\/?tc>/gi, '')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Build a bilingual {en, ar} object, falling back to EN when AR is missing or identical/empty.
 */
export function bi(enVal, arVal) {
  const en = cleanText(enVal);
  const ar = cleanText(arVal);
  return {
    en,
    ar: ar !== '' ? ar : en,
  };
}

/**
 * Normalize an internal or external link URL into clean SPA routes.
 */
export function normalizeUrl(rawHref) {
  if (!rawHref || typeof rawHref !== 'string') return '#';
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed === '#' || trimmed.startsWith('javascript:')) return '#';

  // Keep external non-shaghafhome links intact
  if (/^https?:\/\//i.test(trimmed) && !/^https?:\/\/(www\.)?shaghafhome\.com/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('mailto:') || trimmed.startsWith('tel:')) {
    return trimmed;
  }

  let url = trimmed
    .replace(/^https?:\/\/(www\.)?shaghafhome\.com/i, '')
    .replace(/^(\.\.\/)+/g, '/')
    .replace(/\/index\.html$/i, '')
    .replace(/^index\.html$/i, '/');

  if (!url.startsWith('/')) {
    url = '/' + url;
  }

  // Strip /ar prefix if extracting from ar/index.html
  if (url === '/ar') {
    url = '/';
  } else if (url.startsWith('/ar/')) {
    url = url.slice(3);
  }

  // Remove trailing slash except root
  if (url.length > 1 && url.endsWith('/')) {
    url = url.slice(0, -1);
  }

  return url || '/';
}

/**
 * Parse AED price text (e.g., "4,800.00", "From 530.00") to integer fils (AED x 100).
 */
export function parsePriceFils(text) {
  if (!text || typeof text !== 'string') return null;
  const match = text.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  return Math.round(parseFloat(match[1]) * 100);
}

/**
 * Rewrite internal shaghafhome.com links and cdn/ paths inside HTML fragments.
 */
export function sanitizeExtractedHtml(html) {
  if (!html) return '';
  const $ = cheerio.load(`<div id="__root">${html}</div>`, null, false);
  const root = $('#__root');

  root.find('script, style, noscript, iframe').remove();

  root.find('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (href) {
      $(el).attr('href', normalizeUrl(href));
    }
  });

  root.find('img').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src');
    const local = resolveLocalImage(src);
    if (local) {
      $(el).attr('src', local);
      $(el).removeAttr('srcset');
      $(el).removeAttr('data-src');
    } else {
      $(el).remove();
    }
  });

  return root.html()?.trim() || '';
}

/**
 * Write UTF-8 JSON to api/database/data/<filename>.
 */
export function writeDataJson(filename, data) {
  fs.mkdirSync(DATA_OUT_DIR, { recursive: true });
  const target = path.join(DATA_OUT_DIR, filename);
  fs.writeFileSync(target, JSON.stringify(data, null, 2) + '\n', 'utf8');
  return target;
}
