import { loadHtml, cleanText, bi, normalizeUrl, resolveLocalImage } from '../lib/utils.mjs';

function parsePercent(cssText, varName) {
  const regex = new RegExp(`${varName}\\s*:\\s*([\\d.]+)%`, 'i');
  const m = cssText.match(regex);
  return m ? parseFloat(m[1]) : 50;
}

/**
 * Extract all home page sections in exact reference order from index.html and ar/index.html.
 */
export function extractHomeSections() {
  const $en = loadHtml('index.html');
  const $ar = loadHtml('ar/index.html');
  if (!$en) return { sections: [], mappings: [] };

  const sections = [];
  const mappings = [];

  // Select all template sections inside <main> in exact DOM order
  $en('main [id^="shopify-section-template--"]').each((position, el) => {
    const id = $en(el).attr('id') || '';
    const shortId = id.replace(/^shopify-section-/, '');
    const $sec = $en(el);
    const $secAr = $ar ? $ar(`#${id}`) : null;
    const cls = $sec.attr('class') || '';

    let type = 'rich_text';
    let isVisible = true;
    let settings = {};
    let notes = '';

    // 1. Slideshow
    if (cls.includes('shopify-section--slideshow')) {
      type = 'slideshow';
      const slides = [];
      $sec.find('.slideshow__slide').each((sIdx, slideEl) => {
        const $s = $en(slideEl);
        const $sAr = $secAr ? $secAr.find('.slideshow__slide').eq(sIdx) : null;

        const desktopImg = resolveLocalImage(
          $s.find('img.hidden.sm\\:block, img:not(.sm\\:hidden)').first().attr('src')
          || $s.find('img').first().attr('src')
        );
        const mobileImg = resolveLocalImage($s.find('img.sm\\:hidden').first().attr('src')) || desktopImg;

        const subheadingEn = cleanText($s.find('.prose p.bold, .prose p').first().text());
        const headingEn = cleanText($s.find('.prose p.h0, .prose h1, .prose h2').first().text());
        const btn = $s.find('a.button, a[class*="button"]').first();
        const btnTextEn = cleanText(btn.text());
        const btnUrl = btn.length ? normalizeUrl(btn.attr('href')) : '';

        const subheadingAr = $sAr?.length ? cleanText($sAr.find('.prose p.bold, .prose p').first().text()) : subheadingEn;
        const headingAr = $sAr?.length ? cleanText($sAr.find('.prose p.h0, .prose h1, .prose h2').first().text()) : headingEn;
        const btnTextAr = $sAr?.length ? cleanText($sAr.find('a.button, a[class*="button"]').first().text()) : btnTextEn;

        slides.push({
          image: desktopImg,
          mobile_image: mobileImg,
          heading: bi(headingEn, headingAr),
          subheading: bi(subheadingEn, subheadingAr),
          button_text: bi(btnTextEn, btnTextAr),
          button_url: btnUrl || '/collections',
        });
      });

      settings = { slides };
      notes = `Hero slideshow (${slides.length} slides)`;
    }

    // 2. Collection list
    else if (cls.includes('shopify-section--collection-list')) {
      type = 'collection_list';
      const titleEn = cleanText($sec.find('.section-header h2, .section-header .h2, h2').first().text());
      const titleAr = $secAr?.length ? cleanText($secAr.find('.section-header h2, .section-header .h2, h2').first().text()) : titleEn;
      const viewAllEn = cleanText($sec.find('.section-header a').first().text()) || 'View all';
      const viewAllAr = $secAr?.length ? cleanText($secAr.find('.section-header a').first().text()) : viewAllEn;

      const handles = [];
      $sec.find('a.collection-card').each((_, a) => {
        const norm = normalizeUrl($en(a).attr('href') || '');
        const m = norm.match(/^\/collections\/([^/]+)$/);
        if (m && m[1] !== 'all' && !handles.includes(m[1])) {
          handles.push(m[1]);
        }
      });

      settings = {
        title: bi(titleEn, titleAr),
        view_all_text: bi(viewAllEn, viewAllAr),
        view_all_url: '/collections',
        collection_handles: handles,
      };
      notes = `Collection carousel ("${titleEn}", ${handles.length} collections)`;
    }

    // 3. Featured collection
    else if (cls.includes('shopify-section--featured-collection')) {
      type = 'featured_collection';
      const subheadingEn = cleanText($sec.find('.section-header p:not(.h2):not(.h3)').first().text());
      const headingEn = cleanText($sec.find('.section-header h2, .section-header .h2, h2').first().text());
      const viewAllEl = $sec.find('.section-header a').last();
      const viewAllTextEn = cleanText(viewAllEl.text()) || 'View all';
      const viewAllUrl = normalizeUrl(viewAllEl.attr('href') || '/collections');
      const colMatch = viewAllUrl.match(/^\/collections\/([^/]+)$/);
      const collectionHandle = colMatch ? colMatch[1] : 'all';

      const subheadingAr = $secAr?.length ? cleanText($secAr.find('.section-header p:not(.h2):not(.h3)').first().text()) : subheadingEn;
      const headingAr = $secAr?.length ? cleanText($secAr.find('.section-header h2, .section-header .h2, h2').first().text()) : headingEn;
      const viewAllTextAr = $secAr?.length ? cleanText($secAr.find('.section-header a').last().text()) : viewAllTextEn;

      const cardCount = $sec.find('product-card').length;
      const limit = cardCount > 0 ? cardCount : 6;

      settings = {
        title: bi(headingEn, headingAr),
        subheading: bi(subheadingEn, subheadingAr),
        collection_handle: collectionHandle,
        limit,
        view_all_text: bi(viewAllTextEn, viewAllTextAr),
        view_all_url: viewAllUrl,
      };
      notes = `Featured collection "${headingEn}" -> ${collectionHandle} (limit ${limit})`;
    }

    // 4. Scrolling text
    else if (cls.includes('shopify-section--scrolling-text')) {
      type = 'scrolling_text';
      const seen = new Set();
      const enItems = [];
      $sec.find('.scrolling-text__text, p').each((_, el) => {
        const t = cleanText($en(el).text());
        if (t && !seen.has(t)) {
          seen.add(t);
          enItems.push(t);
        }
      });

      const arSeen = new Set();
      const arItems = [];
      if ($secAr?.length) {
        $secAr.find('.scrolling-text__text, p').each((_, el) => {
          const t = cleanText($ar(el).text());
          if (t && !arSeen.has(t)) {
            arSeen.add(t);
            arItems.push(t);
          }
        });
      }

      settings = {
        items: enItems.map((t, i) => bi(t, arItems[i] || t)),
      };
      notes = `Scrolling text marquee (${enItems.join(' | ')})`;
    }

    // 5. Hot spots
    else if (cls.includes('shopify-section--hot-spots')) {
      type = 'hot_spots';
      const styleText = $sec.find('style').text();
      const image = resolveLocalImage($sec.find('.content-over-media img').first().attr('src'));
      const headingEn = cleanText($sec.find('.section-header h2, .section-header .h2').first().text());
      const headingAr = $secAr?.length ? cleanText($secAr.find('.section-header h2, .section-header .h2').first().text()) : headingEn;

      const spots = [];
      $sec.find('.hot-spot').each((hIdx, spotEl) => {
        const $spot = $en(spotEl);
        const blockId = $spot.attr('id') || '';
        const $spotAr = $secAr?.length ? $secAr.find('.hot-spot').eq(hIdx) : null;

        // Extract CSS coordinates from #blockId rule in <style>
        const blockRuleMatch = styleText.match(new RegExp(`#${blockId}\\s*\\{([^}]+)\\}`));
        const blockCss = blockRuleMatch ? blockRuleMatch[1] : '';
        const x = parsePercent(blockCss, '--hot-spot-horizontal-position');
        const y = parsePercent(blockCss, '--hot-spot-vertical-position');

        const ps = $spot.find('.prose p, p').map((_, p) => cleanText($en(p).text())).get().filter(Boolean);
        const psAr = $spotAr?.length ? $spotAr.find('.prose p, p').map((_, p) => cleanText($ar(p).text())).get().filter(Boolean) : ps;
        const spotTitleEn = ps[0] || '';
        const spotTextEn = ps.slice(1).join(' ');
        const spotTitleAr = psAr[0] || spotTitleEn;
        const spotTextAr = psAr.slice(1).join(' ') || spotTextEn;

        const href = $spot.find('a').first().attr('href') || '';
        const prodMatch = normalizeUrl(href).match(/^\/products\/([^/]+)$/);

        spots.push({
          x,
          y,
          product_handle: prodMatch ? prodMatch[1] : null,
          title: bi(spotTitleEn, spotTitleAr),
          text: bi(spotTextEn, spotTextAr),
        });
      });

      settings = {
        image,
        heading: bi(headingEn, headingAr),
        spots,
      };
      notes = `Hot spots banner (${spots.length} interactive spots)`;
    }

    // 6. Shop the look
    else if (cls.includes('shopify-section--shop-the-look')) {
      type = 'shop_the_look';
      const headingEn = cleanText($sec.find('.section-header h2, .section-header .h2, h2').first().text());
      const headingAr = $secAr?.length ? cleanText($secAr.find('.section-header h2, .section-header .h2, h2').first().text()) : headingEn;

      const looks = [];
      const lookContainers = $sec.find('.shop-the-look__item').length
        ? $sec.find('.shop-the-look__item')
        : $sec.find('shop-the-look, .shop-the-look');

      lookContainers.each((_, lookEl) => {
        const $look = $en(lookEl);
        const lookImg = resolveLocalImage($look.find('> img, .shop-the-look__image img, img.rounded').first().attr('src'));
        const dots = $look.find('page-dots.sm-max\\:hidden .shop-the-look__dot, .shop-the-look__dot');
        const cards = $look.find('product-card');

        const spots = [];
        cards.each((cIdx, cardEl) => {
          const handle = ($en(cardEl).attr('handle') || '').trim();
          const dotStyle = dots.eq(cIdx).attr('style') || '';
          const x = parsePercent(dotStyle, '--shop-the-look-dot-left');
          const y = parsePercent(dotStyle, '--shop-the-look-dot-top');
          if (handle) {
            spots.push({ x, y, product_handle: handle });
          }
        });

        if (lookImg || spots.length) {
          looks.push({ image: lookImg, spots });
        }
      });

      settings = {
        heading: bi(headingEn, headingAr),
        looks,
      };
      notes = `Shop the look ("${headingEn}", ${looks.length} look(s), ${looks.reduce((s, l) => s + l.spots.length, 0)} products)`;
    }

    // 7. Images with text scrolling
    else if (cls.includes('shopify-section--images-and-text-scrolling')) {
      type = 'images_with_text_scrolling';
      const items = [];
      $sec.find('.images-scrolling-mobile__item').each((iIdx, itemEl) => {
        const $item = $en(itemEl);
        const $itemAr = $secAr?.length ? $secAr.find('.images-scrolling-mobile__item').eq(iIdx) : null;
        const image = resolveLocalImage($item.find('img').first().attr('src'));
        const hEn = cleanText($item.find('.prose p.h1, .prose h2, .prose h1').first().text());
        const tEn = cleanText($item.find('.prose p:not(.h1)').first().text());
        const hAr = $itemAr?.length ? cleanText($itemAr.find('.prose p.h1, .prose h2, .prose h1').first().text()) : hEn;
        const tAr = $itemAr?.length ? cleanText($itemAr.find('.prose p:not(.h1)').first().text()) : tEn;
        items.push({
          image,
          heading: bi(hEn, hAr),
          text: bi(tEn, tAr),
        });
      });

      settings = { items };
      notes = `Images with text scrolling (${items.length} story blocks)`;
    }

    // 8. Revealed image on scroll
    else if (cls.includes('shopify-section--revealed-image')) {
      type = 'revealed_image_on_scroll';
      const desktopImg = resolveLocalImage(
        $sec.find('.revealed-image__image-clipper img.hidden.md\\:block, .revealed-image__image-clipper img').first().attr('src')
      );
      const mobileImg = resolveLocalImage($sec.find('.revealed-image__image-clipper img.md\\:hidden').first().attr('src')) || desktopImg;
      const headingEn = cleanText($sec.find('.revealed-image__content--outside p, .revealed-image__content--outside h2').first().text());
      const headingAr = $secAr?.length
        ? cleanText($secAr.find('.revealed-image__content--outside p, .revealed-image__content--outside h2').first().text())
        : headingEn;
      const btn = $sec.find('.revealed-image__content--outside a').first();

      settings = {
        image: desktopImg,
        mobile_image: mobileImg,
        heading: bi(headingEn, headingAr),
        text: bi('', ''),
        button_text: bi(cleanText(btn.text()), cleanText(btn.text())),
        button_url: btn.length ? normalizeUrl(btn.attr('href')) : '/collections',
      };
      notes = `Revealed image on scroll ("${headingEn}")`;
    }

    // 9. Blog posts
    else if (cls.includes('shopify-section--blog-posts')) {
      type = 'blog_posts';
      const titleEn = cleanText($sec.find('.section-header h2, .section-header .h2, h2').first().text()) || 'Blog posts';
      const titleAr = $secAr?.length ? cleanText($secAr.find('.section-header h2, .section-header .h2, h2').first().text()) : titleEn;
      const viewAllEl = $sec.find('.section-header a').last();
      const viewAllTextEn = cleanText(viewAllEl.text()) || 'View all';
      const viewAllTextAr = $secAr?.length ? cleanText($secAr.find('.section-header a').last().text()) : viewAllTextEn;
      const limit = $sec.find('blog-post-card, .blog-post-card').length || 3;

      settings = {
        title: bi(titleEn, titleAr),
        limit,
        view_all_text: bi(viewAllTextEn, viewAllTextAr),
        view_all_url: '/blogs/news',
      };
      notes = `Blog posts grid (limit ${limit})`;
    }

    // 10. FAQ
    else if (cls.includes('shopify-section--faq')) {
      type = 'faq';
      const titleEn = cleanText($sec.find('.faq__content h2, .faq__content .h2, h2').first().text()) || 'Most Asked Questions';
      const subheadingEn = cleanText($sec.find('.faq__content .prose p').first().text());
      const titleAr = $secAr?.length ? cleanText($secAr.find('.faq__content h2, .faq__content .h2, h2').first().text()) : titleEn;
      const subheadingAr = $secAr?.length ? cleanText($secAr.find('.faq__content .prose p').first().text()) : subheadingEn;

      const items = [];
      $sec.find('details, .accordion').each((fIdx, fEl) => {
        const $f = $en(fEl);
        const $fAr = $secAr?.length ? $secAr.find('details, .accordion').eq(fIdx) : null;
        // Impact accordion puts question inside summary span; avoid duplicate text
        const qEn = cleanText($f.find('summary span').first().text() || $f.find('summary').first().text());
        const aEn = cleanText($f.find('.accordion__content .prose, .accordion__content').first().text());
        const qAr = $fAr?.length ? cleanText($fAr.find('summary span').first().text() || $fAr.find('summary').first().text()) : qEn;
        const aAr = $fAr?.length ? cleanText($fAr.find('.accordion__content .prose, .accordion__content').first().text()) : aEn;

        if (qEn) {
          items.push({
            question: bi(qEn, qAr),
            answer: bi(aEn, aAr),
          });
        }
      });

      settings = {
        title: bi(titleEn, titleAr),
        subheading: bi(subheadingEn, subheadingAr),
        items,
      };
      notes = `FAQ accordion (${items.length} questions)`;
    }

    // 11. Custom / App blocks mapped to rich_text
    else {
      type = 'rich_text';
      const clone = $sec.clone();
      clone.find('style, script').remove();
      const visibleText = cleanText(clone.text());

      // Judge.me reviews carousel block
      if ($sec.find('.jdgm-carousel-wrapper').length > 0) {
        const headingEn = cleanText($sec.find('.jdgm-carousel-title').first().text()) || 'Let customers speak for us';
        const score = $sec.find('.jdgm-all-reviews-rating').attr('data-score') || '4.82';
        const count = $sec.find('.jdgm-carousel-number-of-reviews').attr('data-number-of-reviews') || '131';
        settings = {
          heading: bi(headingEn, headingEn),
          text: bi(
            `<p>Rated <strong>${score} / 5</strong> from <strong>${count} verified customer reviews</strong>.</p>`,
            `<p>تقييم <strong>${score} / 5</strong> من <strong>${count} تقييم عملاء</strong>.</p>`
          ),
          button_text: bi('Read all reviews', 'اقرأ جميع التقييمات'),
          button_url: '/pages/customer-reviews-and-images',
          rating_average: parseFloat(score),
          rating_count: parseInt(count, 10),
        };
        notes = `Judge.me reviews carousel block (${score}/5 from ${count} reviews) mapped to rich_text`;
      } else if ($sec.find('#insta-feed').length > 0) {
        isVisible = false;
        settings = {
          heading: bi('Follow us on Instagram', 'تابعونا على إنستغرام'),
          text: bi('<p>@shaghaf.home</p>', '<p>@shaghaf.home</p>'),
          button_text: bi('Visit Instagram', 'زيارة إنستغرام'),
          button_url: 'https://instagram.com/shaghaf.home?igshid=NTc4MTIwNjQ2YQ==',
        };
        notes = 'Instafeed app block (empty client-side widget in reference HTML; hidden by default, mapped to rich_text)';
      } else if (!visibleText) {
        isVisible = false;
        settings = {
          heading: bi('', ''),
          text: bi('', ''),
          button_text: bi('', ''),
          button_url: '',
        };
        notes = 'Empty Shopify section placeholder in reference HTML (hidden by default, mapped to rich_text)';
      } else {
        settings = {
          heading: bi('', ''),
          text: bi(`<p>${visibleText}</p>`, `<p>${visibleText}</p>`),
          button_text: bi('', ''),
          button_url: '',
        };
        notes = 'Custom HTML block mapped to rich_text';
      }
    }

    sections.push({
      type,
      position,
      is_visible: isVisible,
      settings,
    });

    mappings.push({
      position,
      reference_id: shortId,
      type,
      is_visible: isVisible,
      notes,
    });
  });

  return { sections, mappings };
}
