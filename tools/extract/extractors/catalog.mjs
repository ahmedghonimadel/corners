import fs from 'node:fs';
import path from 'node:path';
import {
  WEBSITE_DIR,
  loadHtml,
  cleanText,
  bi,
  normalizeUrl,
  parsePriceFils,
  resolveLocalImage,
  sanitizeExtractedHtml,
} from '../lib/utils.mjs';

/**
 * Parse ShopifyAnalytics `var meta = {"products": ...}` from raw HTML string.
 */
function parseMetaProducts(rawHtml) {
  const match = rawHtml.match(/var meta = (\{"products":[\s\S]*?\});/);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[1]);
    return Array.isArray(parsed.products) ? parsed.products : [];
  } catch {
    return [];
  }
}

/**
 * Extract product data from a <product-card> element.
 */
function parseProductCard($, el, collectionTag = null) {
  const $card = $(el);
  const handle = ($card.attr('handle') || '').trim();
  if (!handle) return null;

  const title = cleanText($card.find('.product-card__title').first().text());

  // Prices
  const salePriceEl = $card.find('price-list sale-price').first();
  const comparePriceEl = $card.find('price-list compare-at-price').first();

  let priceText = '';
  if (salePriceEl.length) {
    const cloned = salePriceEl.clone();
    cloned.find('.sr-only').remove();
    priceText = cloned.text();
  } else {
    const cloned = $card.find('price-list').first().clone();
    cloned.find('.sr-only').remove();
    priceText = cloned.text();
  }
  const price = parsePriceFils(priceText);

  let compareAtPrice = null;
  if (comparePriceEl.length) {
    const cloned = comparePriceEl.clone();
    cloned.find('.sr-only').remove();
    compareAtPrice = parsePriceFils(cloned.text());
  }

  // Availability
  const badgeText = $card.find('.product-card__badge-list, .product-card__quick-buy').text();
  const isSoldOut =
    $card.find('.badge--sold-out, sold-out-badge').length > 0 ||
    /\bsold out\b/i.test(badgeText) ||
    /نفد من المخزون/.test(badgeText);

  // Images (mapped strictly to local /cdn/shop/... paths)
  const images = [];
  const seenPaths = new Set();
  $card.find('.product-card__figure img').each((_, img) => {
    const src = $(img).attr('src') || $(img).attr('data-src');
    const localPath = resolveLocalImage(src);
    if (localPath && !seenPaths.has(localPath)) {
      seenPaths.add(localPath);
      const alt = cleanText($(img).attr('alt') || '');
      images.push({
        path: localPath,
        alt: alt || null,
      });
    }
  });

  // Rating badge if present
  let rating = null;
  const badge = $card.find('.jdgm-prev-badge').first();
  if (badge.length) {
    const avg = parseFloat(badge.attr('data-average-rating') || '0');
    const count = parseInt(badge.attr('data-number-of-reviews') || '0', 10);
    if (count > 0) {
      rating = { average: avg, count };
    }
  }

  const tags = new Set();
  if (compareAtPrice && price && compareAtPrice > price) {
    tags.add('on-sale');
  }
  if (collectionTag && collectionTag !== 'all') {
    tags.add(collectionTag);
  }

  return {
    handle,
    title,
    price,
    compareAtPrice: compareAtPrice && price && compareAtPrice > price ? compareAtPrice : null,
    available: !isSoldOut,
    images,
    rating,
    tags: [...tags],
  };
}

/**
 * Extract collections and products from reference HTML pages.
 */
export function extractCatalog() {
  const collectionsMap = new Map();
  const productsMap = new Map();
  const metaMap = new Map();

  const ensureProduct = (handle) => {
    if (!productsMap.has(handle)) {
      productsMap.set(handle, {
        handle,
        titleEn: '',
        titleAr: '',
        description: null,
        vendor: 'shaghaf.home',
        product_type: null,
        price: 0,
        compare_at_price: null,
        available: true,
        stock: 10,
        sku: null,
        status: 'active',
        images: [],
        _imageMap: new Map(),
        variants: [],
        rating: { average: 0, count: 0 },
        _tags: new Set(),
      });
    }
    return productsMap.get(handle);
  };

  const mergeCard = (card, locale = 'en') => {
    const prod = ensureProduct(card.handle);
    if (locale === 'en') {
      if (card.title && !prod.titleEn) prod.titleEn = card.title;
    } else if (locale === 'ar') {
      if (card.title && !prod.titleAr) prod.titleAr = card.title;
    }

    if (card.price !== null && (prod.price === 0 || locale === 'en')) {
      prod.price = card.price;
    }
    if (card.compareAtPrice !== null && !prod.compare_at_price) {
      prod.compare_at_price = card.compareAtPrice;
    }
    if (!card.available) {
      prod.available = false;
      prod.stock = 0;
    }

    for (const img of card.images) {
      if (!prod._imageMap.has(img.path)) {
        prod._imageMap.set(img.path, {
          path: img.path,
          altEn: locale === 'en' ? img.alt : null,
          altAr: locale === 'ar' ? img.alt : null,
        });
      } else {
        const existing = prod._imageMap.get(img.path);
        if (locale === 'en' && !existing.altEn && img.alt) existing.altEn = img.alt;
        if (locale === 'ar' && !existing.altAr && img.alt) existing.altAr = img.alt;
      }
    }

    if (card.rating && card.rating.count > 0) {
      prod.rating = card.rating;
    }
    for (const t of card.tags) {
      prod._tags.add(t);
    }
  };

  // 1. Seed collection metadata from collections/index.html
  const $colsIndex = loadHtml('collections/index.html');
  const indexOrder = [];
  if ($colsIndex) {
    $colsIndex('main .collection-card').each((_, el) => {
      const $el = $colsIndex(el);
      const href = $el.attr('href') || $el.find('a').attr('href') || '';
      const norm = normalizeUrl(href);
      const m = norm.match(/^\/collections\/([^/]+)$/);
      if (!m) return;
      const handle = m[1];
      if (handle === 'all') return;
      const title = cleanText($el.text());
      const imgSrc = $el.find('img').first().attr('src');
      const localImg = resolveLocalImage(imgSrc);
      if (!collectionsMap.has(handle)) {
        collectionsMap.set(handle, {
          handle,
          titleEn: title,
          titleAr: '',
          descriptionEn: null,
          descriptionAr: null,
          image: localImg,
          product_handles: [],
        });
        indexOrder.push(handle);
      }
    });
  }

  // 2. Scan home page (EN and AR) for collection_list titles/images and product cards
  for (const [locale, file] of [
    ['en', 'index.html'],
    ['ar', 'ar/index.html'],
  ]) {
    const $home = loadHtml(file);
    if (!$home) continue;

    // Collection list on home
    $home('.shopify-section--collection-list a.collection-card').each((_, el) => {
      const $el = $home(el);
      const norm = normalizeUrl($el.attr('href') || '');
      const m = norm.match(/^\/collections\/([^/]+)$/);
      if (!m || m[1] === 'all') return;
      const handle = m[1];
      const title = cleanText($el.text());
      const localImg = resolveLocalImage($el.find('img').first().attr('src'));

      if (!collectionsMap.has(handle)) {
        collectionsMap.set(handle, {
          handle,
          titleEn: locale === 'en' ? title : '',
          titleAr: locale === 'ar' ? title : '',
          descriptionEn: null,
          descriptionAr: null,
          image: localImg,
          product_handles: [],
        });
      } else {
        const col = collectionsMap.get(handle);
        if (locale === 'en' && !col.titleEn && title) col.titleEn = title;
        if (locale === 'ar' && !col.titleAr && title) col.titleAr = title;
        if (!col.image && localImg) col.image = localImg;
      }
    });

    // Product cards on home
    $home('main product-card').each((_, el) => {
      const card = parseProductCard($home, el);
      if (card) mergeCard(card, locale);
    });
  }

  // 3. Scan every collections/<handle>/index.html
  const colsDir = path.join(WEBSITE_DIR, 'collections');
  if (fs.existsSync(colsDir)) {
    const folders = fs
      .readdirSync(colsDir)
      .filter((f) => fs.statSync(path.join(colsDir, f)).isDirectory())
      .sort();

    for (const handle of folders) {
      const relPath = `collections/${handle}/index.html`;
      const fullPath = path.join(WEBSITE_DIR, relPath);
      if (!fs.existsSync(fullPath)) continue;

      const rawHtml = fs.readFileSync(fullPath, 'utf8');
      for (const mp of parseMetaProducts(rawHtml)) {
        if (mp.handle) metaMap.set(mp.handle, mp);
      }

      const $col = loadHtml(relPath);
      if (!$col) continue;

      const h1Title = cleanText($col('main h1').first().text());
      const descEl = $col('main .collection-header .prose, main .collection-info__description').first();
      const descHtml = descEl.length ? sanitizeExtractedHtml(descEl.html()) : null;

      const gridHandles = [];
      const seenGrid = new Set();
      $col('main product-card').each((_, el) => {
        const card = parseProductCard($col, el, handle);
        if (!card) return;
        mergeCard(card, 'en');
        if (!seenGrid.has(card.handle)) {
          seenGrid.add(card.handle);
          gridHandles.push(card.handle);
        }
      });

      if (handle === 'all') {
        continue; // Virtual "all" collection excluded from collections.json, products kept
      }

      if (!collectionsMap.has(handle)) {
        collectionsMap.set(handle, {
          handle,
          titleEn: h1Title || handle,
          titleAr: '',
          descriptionEn: descHtml || null,
          descriptionAr: null,
          image: null,
          product_handles: gridHandles,
        });
      } else {
        const col = collectionsMap.get(handle);
        if (!col.titleEn && h1Title) col.titleEn = h1Title;
        if (descHtml) col.descriptionEn = descHtml;
        col.product_handles = gridHandles;
      }
    }
  }

  // 4. Enrich products with ShopifyAnalytics meta (vendor, product_type, sku, variants)
  for (const [handle, prod] of productsMap.entries()) {
    const meta = metaMap.get(handle);
    if (meta) {
      if (meta.vendor) prod.vendor = cleanText(meta.vendor);
      if (meta.type) prod.product_type = cleanText(meta.type);
      const variants = Array.isArray(meta.variants) ? meta.variants : [];
      if (variants.length > 0) {
        prod.sku = variants[0].sku || null;
        if (prod.price === 0 && typeof variants[0].price === 'number') {
          prod.price = variants[0].price;
        }
        // Store real variants when multi-variant or public_title is set
        const hasNamedVariants = variants.length > 1 || variants.some((v) => v.public_title);
        if (hasNamedVariants) {
          prod.variants = variants.map((v, idx) => {
            const vTitle = cleanText(v.public_title || v.name || `Option ${idx + 1}`);
            return {
              title: bi(vTitle, vTitle),
              sku: v.sku || null,
              price: typeof v.price === 'number' ? v.price : prod.price,
              compare_at_price: null,
              stock: prod.available ? 10 : 0,
              options: v.public_title ? { Option: v.public_title } : {},
              position: idx,
            };
          });
        }
      }
    }
  }

  // 5. Finalize products array
  const products = [...productsMap.values()].map((p) => {
    const images = [...p._imageMap.values()].map((img) => ({
      path: img.path,
      alt: img.altEn || img.altAr ? bi(img.altEn || p.titleEn, img.altAr || p.titleEn) : null,
    }));

    return {
      handle: p.handle,
      title: bi(p.titleEn || p.handle, p.titleAr),
      description: p.description,
      vendor: p.vendor,
      product_type: p.product_type,
      price: p.price,
      compare_at_price: p.compare_at_price,
      available: p.available,
      stock: p.stock,
      sku: p.sku,
      status: p.status,
      images,
      variants: p.variants,
      rating: p.rating,
      tags: [...p._tags],
    };
  });

  // Lookup map for product fallback images on collections lacking mirrored banner images
  const productFirstImage = new Map();
  for (const p of products) {
    if (p.images.length > 0) {
      productFirstImage.set(p.handle, p.images[0].path);
    }
  }

  // Sort collections: collections/index.html order first, then remaining folders alphabetically
  const orderedHandles = [
    ...indexOrder.filter((h) => collectionsMap.has(h)),
    ...[...collectionsMap.keys()].filter((h) => !indexOrder.includes(h)).sort(),
  ];

  const collections = orderedHandles.map((handle, idx) => {
    const c = collectionsMap.get(handle);
    let image = c.image;
    if (!image) {
      for (const ph of c.product_handles) {
        const candidate = productFirstImage.get(ph);
        if (candidate) {
          image = candidate;
          break;
        }
      }
    }

    return {
      handle: c.handle,
      title: bi(c.titleEn || c.handle, c.titleAr),
      description: c.descriptionEn ? bi(c.descriptionEn, c.descriptionAr) : null,
      image,
      sort_order: idx,
      is_published: true,
      product_handles: c.product_handles,
    };
  });

  return { collections, products };
}
