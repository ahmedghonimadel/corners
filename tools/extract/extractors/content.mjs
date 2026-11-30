import fs from 'node:fs';
import path from 'node:path';
import {
  WEBSITE_DIR,
  loadHtml,
  cleanText,
  bi,
  normalizeUrl,
  resolveLocalImage,
  sanitizeExtractedHtml,
} from '../lib/utils.mjs';

function extractSeo($) {
  const title = cleanText($('title').first().text()) || null;
  const description = cleanText($('meta[name="description"]').attr('content') || '') || null;
  return { title, description };
}

function extractPageFile(relPath, type, handle) {
  const $ = loadHtml(relPath);
  if (!$) return null;

  let title = cleanText($('main h1').first().text());
  if (!title) {
    title = cleanText($('main h2').first().text());
  }
  if (!title) {
    title = cleanText($('title').first().text()).replace(/\s*[–—|-]\s*SHAGHAF HOME.*$/i, '');
  }

  let bodyEl = null;
  if (type === 'policy') {
    bodyEl = $('main .shopify-policy__body, main .prose, main .rte').first();
  } else {
    bodyEl = $('main .page .prose, main .page .rte, main .prose, main .rte').first();
  }

  let bodyHtml = '';
  if (bodyEl && bodyEl.length) {
    bodyHtml = sanitizeExtractedHtml(bodyEl.html());
  } else if (handle === 'contact') {
    const contactText = cleanText($('main p').first().text());
    bodyHtml = contactText ? `<p>${contactText}</p>` : '';
  }

  // Filter out accidentally captured cookie banner prose if page itself is empty
  if (bodyHtml.includes('Cookie policy') && bodyHtml.includes('We use cookies and similar technologies')) {
    bodyHtml = '';
  }

  return {
    handle,
    type,
    title,
    body: bodyHtml,
    seo: extractSeo($),
  };
}

/**
 * Extract all pages and policies into pages.json format.
 */
export function extractPages() {
  const pages = [];

  for (const [dirName, type] of [
    ['pages', 'page'],
    ['policies', 'policy'],
  ]) {
    const baseDir = path.join(WEBSITE_DIR, dirName);
    if (!fs.existsSync(baseDir)) continue;

    const entries = fs
      .readdirSync(baseDir)
      .filter((name) => fs.statSync(path.join(baseDir, name)).isDirectory())
      .sort();

    for (const handle of entries) {
      const enRel = `${dirName}/${handle}/index.html`;
      const arRel = `ar/${dirName}/${handle}/index.html`;
      const enData = extractPageFile(enRel, type, handle);
      if (!enData) continue;
      const arData = extractPageFile(arRel, type, handle);

      pages.push({
        handle,
        type,
        title: bi(enData.title, arData?.title || enData.title),
        body: {
          en: enData.body,
          ar: arData?.body ? arData.body : enData.body,
        },
        is_published: true,
        seo: enData.seo,
      });
    }
  }

  return pages;
}

/**
 * Parse "Nov 27, 2026" or "10/26/2026" to ISO date string.
 */
function parseDateIso(str) {
  const cleaned = cleanText(str);
  if (!cleaned) return '2026-11-01 00:00:00';
  const parsed = new Date(cleaned);
  if (Number.isNaN(parsed.getTime())) return '2026-11-01 00:00:00';
  return parsed.toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Extract blog posts from blogs/news/index.html.
 */
export function extractBlogPosts() {
  const $en = loadHtml('blogs/news/index.html');
  const $ar = loadHtml('ar/blogs/news/index.html');
  if (!$en) return [];

  const posts = [];
  const seen = new Set();

  $en('blog-post-card, .blog-post-card').each((idx, el) => {
    const $card = $en(el);
    const href = $card.find('a.blog-post-card__figure, .blog-post-card__info a').first().attr('href') || '';
    const norm = normalizeUrl(href);
    const match = norm.match(/\/blogs\/news\/([^/]+)$/);
    const handle = match ? match[1] : `post-${idx + 1}`;
    if (seen.has(handle)) return;
    seen.add(handle);

    const titleEn = cleanText($card.find('.blog-post-card__info .h2, .blog-post-card__info .h3, .blog-post-card__info .h4, .blog-post-card__info a').first().text());
    const excerptEn = cleanText($card.find('.blog-post-card__info p').not('.h2, .h3, .h4').first().text());
    const dateStr = cleanText($card.find('.blog-post-card__meta span').first().text());
    const imgSrc = $card.find('img').first().attr('src');
    const localImg = resolveLocalImage(imgSrc);

    let titleAr = titleEn;
    let excerptAr = excerptEn;
    if ($ar) {
      const $arCard = $ar('blog-post-card, .blog-post-card').eq(idx);
      if ($arCard.length) {
        titleAr = cleanText($arCard.find('.blog-post-card__info .h2, .blog-post-card__info .h3, .blog-post-card__info .h4, .blog-post-card__info a').first().text()) || titleEn;
        excerptAr = cleanText($arCard.find('.blog-post-card__info p').not('.h2, .h3, .h4').first().text()) || excerptEn;
      }
    }

    const bodyEn = excerptEn ? `<p>${excerptEn}</p>` : `<p>${titleEn}</p>`;
    const bodyAr = excerptAr ? `<p>${excerptAr}</p>` : `<p>${titleAr}</p>`;

    posts.push({
      handle,
      title: bi(titleEn, titleAr),
      excerpt: bi(excerptEn, excerptAr),
      body: { en: bodyEn, ar: bodyAr },
      image: localImg,
      author: 'SHAGHAF HOME',
      published_at: parseDateIso(dateStr),
    });
  });

  return posts;
}

/**
 * Normalize a string into lowercase alphanumeric tokens for fuzzy product matching.
 */
function toSlug(str) {
  return cleanText(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Match a review's product title or image filename to an extracted product handle.
 */
function matchProductHandle(productTitle, productImgUrl, products) {
  const titleSlug = toSlug(productTitle);
  const imgBase = productImgUrl
    ? path.posix
        .basename(productImgUrl.split('?')[0])
        .replace(/_\d+x\d+(?=\.[a-z0-9]+$)/i, '')
        .replace(/\.[a-z0-9]+$/i, '')
        .replace(/-\d+$/, '')
    : '';

  // 1. Exact handle or exact lowercase title match
  for (const p of products) {
    if (p.handle === titleSlug || p.handle === imgBase) return p.handle;
    if (toSlug(p.title.en) === titleSlug) return p.handle;
  }

  // 2. Prefix / substring match on handle or image path (avoid tiny handle collisions like 'art' in 'artist')
  for (const p of products) {
    if (titleSlug && titleSlug.length >= 6 && p.handle.length >= 6 && (p.handle.includes(titleSlug) || titleSlug.includes(p.handle))) {
      return p.handle;
    }
    if (imgBase && imgBase.length >= 6 && p.images.some((im) => im.path.includes(imgBase))) {
      return p.handle;
    }
  }

  // 3. Token overlap scoring
  const targetTokens = new Set((titleSlug || imgBase).split('-').filter((t) => t.length > 2));
  let bestHandle = null;
  let bestScore = 0;
  for (const p of products) {
    const prodTokens = p.handle.split('-').filter((t) => t.length > 2);
    let matches = 0;
    for (const t of prodTokens) {
      if (targetTokens.has(t)) matches++;
    }
    const score = matches / Math.max(targetTokens.size, prodTokens.length, 1);
    if (matches >= 2 && score > bestScore) {
      bestScore = score;
      bestHandle = p.handle;
    }
  }

  return bestHandle;
}

/**
 * Extract reviews from Judge.me carousel/widgets on review pages and index.html,
 * linked to products where possible.
 */
export function extractReviews(products) {
  const sources = [
    'pages/customer-reviews-and-images/index.html',
    'pages/reviews/index.html',
    'index.html',
  ];

  const reviews = [];
  const seen = new Set();

  for (const relPath of sources) {
    const $ = loadHtml(relPath);
    if (!$) continue;

    $('.jdgm-carousel-item, .jdgm-rev').each((_, el) => {
      const $el = $(el);
      const author = cleanText(
        $el.find('.jdgm-carousel-item__reviewer-name, .jdgm-rev__author').first().text()
      );
      const title = cleanText(
        $el.find('.jdgm-carousel-item__review-title, .jdgm-rev__title').first().text()
      );
      const body = cleanText(
        $el.find('.jdgm-carousel-item__review-body, .jdgm-rev__body').first().text()
      );
      if (!author || !body) return;

      const dedupeKey = `${author.toLowerCase()}::${body.toLowerCase().slice(0, 60)}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);

      const ratingAttr = $el.find('.jdgm-carousel-item__review-rating, .jdgm-rev__rating').first().attr('data-score');
      const starsOn = $el.find('.jdgm-star.jdgm--on').length;
      const rating = ratingAttr ? Math.round(parseFloat(ratingAttr)) : starsOn || 5;

      const dateStr = cleanText(
        $el.find('.jdgm-carousel-item__timestamp, .jdgm-rev__timestamp').first().text()
      );
      const productImg = $el.find('.jdgm-carousel-item__product-image').first().attr('data-src')
        || $el.find('.jdgm-carousel-item__product-image').first().attr('src')
        || '';
      const productTitle = cleanText(
        $el.find('.jdgm-carousel-item__product-image').first().attr('alt')
        || $el.find('.jdgm-carousel-item__product-title').first().text()
      );

      const productHandle = matchProductHandle(productTitle, productImg, products);

      reviews.push({
        product_handle: productHandle,
        product_title: productTitle || null,
        author_name: author,
        rating: Math.min(5, Math.max(1, rating)),
        title: title || null,
        body,
        is_published: true,
        created_at: parseDateIso(dateStr),
      });
    });
  }

  return reviews;
}
