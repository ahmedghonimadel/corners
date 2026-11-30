import { loadHtml, cleanText, bi, normalizeUrl, resolveLocalImage } from '../lib/utils.mjs';

function parseMainMenu($) {
  const items = [];
  const nav = $('header nav.header__link-list > ul > li');

  nav.each((_, li) => {
    const $li = $(li);
    const directLink = $li.children('a').first();
    const summary = $li.find('> details > summary').first();

    let title = '';
    let url = '#';
    if (directLink.length) {
      title = cleanText(directLink.text());
      url = normalizeUrl(directLink.attr('href'));
    } else if (summary.length) {
      title = cleanText(summary.text());
      url = normalizeUrl(summary.attr('data-url') || summary.find('a').attr('href') || '#');
    }

    if (!title) return;

    const children = [];
    // Dropdown menu items
    $li.find('.dropdown-menu a').each((__, a) => {
      const $a = $(a);
      const childTitle = cleanText($a.text());
      if (!childTitle) return;
      const childImg = resolveLocalImage($a.find('img').first().attr('src'));
      children.push({
        title: childTitle,
        url: normalizeUrl($a.attr('href')),
        image: childImg,
        children: [],
      });
    });

    // Mega menu items (if any)
    if (children.length === 0) {
      $li.find('.mega-menu__nav > ul > li').each((__, colLi) => {
        const $col = $(colLi);
        const colLink = $col.children('a').first();
        const colTitle = cleanText(colLink.text());
        if (!colTitle) return;
        const subChildren = [];
        $col.find('> ul > li > a').each((___, subA) => {
          const st = cleanText($(subA).text());
          if (!st) return;
          subChildren.push({
            title: st,
            url: normalizeUrl($(subA).attr('href')),
            image: resolveLocalImage($(subA).find('img').first().attr('src')),
            children: [],
          });
        });
        children.push({
          title: colTitle,
          url: normalizeUrl(colLink.attr('href')),
          image: resolveLocalImage(colLink.find('img').first().attr('src')),
          children: subChildren,
        });
      });
    }

    items.push({
      title,
      url,
      image: null,
      children,
    });
  });

  return items;
}

function mergeBilingualMenu(enItems, arItems) {
  return enItems.map((enItem, idx) => {
    const arItem = arItems[idx];
    const arTitle = arItem && arItem.title ? arItem.title : enItem.title;
    return {
      title: bi(enItem.title, arTitle),
      url: enItem.url,
      image: enItem.image,
      children: mergeBilingualMenu(enItem.children || [], arItem?.children || []),
    };
  });
}

function parseFooterMenus($) {
  const columns = [];
  $('#shopify-section-sections--19110751568049__footer .footer__block--menu').each((_, block) => {
    const $block = $(block);
    const heading = cleanText($block.find('p.bold, .footer__block-title, h2, h3').first().text());
    const links = [];
    $block.find('ul a, a').each((__, a) => {
      const $a = $(a);
      const t = cleanText($a.text());
      if (!t) return;
      links.push({
        title: t,
        url: normalizeUrl($a.attr('href')),
        children: [],
      });
    });
    if (heading || links.length) {
      columns.push({
        title: heading,
        url: '#',
        children: links,
      });
    }
  });
  return columns;
}

function parseAnnouncement($) {
  const seen = new Set();
  const messages = [];
  $('#shopify-section-sections--19110751633585__announcement-bar p, #shopify-section-sections--19110751633585__announcement-bar .announcement-bar__message').each((_, el) => {
    const text = cleanText($(el).text());
    if (text && !seen.has(text)) {
      seen.add(text);
      messages.push(text);
    }
  });
  return messages;
}

function parseTextWithIcons($) {
  const items = [];
  $('#shopify-section-sections--19110751568049__text-with-icons .text-with-icons__item').each((_, el) => {
    const $el = $(el);
    const svgCls = $el.find('svg').first().attr('class') || '';
    const iconMatch = svgCls.match(/icon-([a-z0-9-]+)/i);
    const icon = iconMatch ? iconMatch[1] : 'picto-box';
    const ps = $el
      .find('.text-with-icons__text-wrapper p')
      .map((__, p) => cleanText($(p).text()))
      .get()
      .filter(Boolean);
    const title = ps[0] || '';
    const text = ps.slice(1).join(' ');
    if (title) {
      items.push({ icon, title, text });
    }
  });
  return items;
}

function parseSocial($) {
  const social = {};
  $('#shopify-section-sections--19110751568049__footer .social-media a').each((_, a) => {
    const href = ($(a).attr('href') || '').trim();
    if (!href) return;
    if (/instagram\.com/i.test(href)) social.instagram = href;
    else if (/tiktok\.com/i.test(href)) social.tiktok = href;
    else if (/facebook\.com/i.test(href)) social.facebook = href;
    else if (/pin\.it|pinterest\.com/i.test(href)) social.pinterest = href;
    else if (/youtube\.com/i.test(href)) social.youtube = href;
  });
  return social;
}

function parseNewsletter($) {
  const block = $('#shopify-section-sections--19110751568049__footer .footer__block--newsletter');
  const title = cleanText(block.find('p.h3, p.h4, p.h5, p.h6, p.bold, .prose p').first().text());
  const extraText = cleanText(block.find('.prose p').slice(1).text());
  return {
    title: title || 'Sign up for new stories and personal offers',
    text: extraText || '',
  };
}

/**
 * Extract menus.json and settings.json from EN and AR index pages.
 */
export function extractNavigationAndSettings() {
  const $en = loadHtml('index.html');
  const $ar = loadHtml('ar/index.html');

  // 1. Menus
  const enMain = $en ? parseMainMenu($en) : [];
  const arMain = $ar ? parseMainMenu($ar) : [];
  const mainMenu = mergeBilingualMenu(enMain, arMain);

  const enFooterCols = $en ? parseFooterMenus($en) : [];
  const arFooterCols = $ar ? parseFooterMenus($ar) : [];
  const footerTree = mergeBilingualMenu(enFooterCols, arFooterCols);

  const menus = [
    { handle: 'main-menu', items: mainMenu },
    { handle: 'footer', items: footerTree },
  ];

  // Also expose individual footer column handles (footer-company-info, footer-customer-care, footer-legal)
  for (const col of footerTree) {
    const enTitle = col.title.en.toLowerCase();
    let handle = null;
    if (enTitle.includes('company')) handle = 'footer-company-info';
    else if (enTitle.includes('customer')) handle = 'footer-customer-care';
    else if (enTitle.includes('polic')) handle = 'footer-legal';
    if (handle) {
      menus.push({ handle, items: col.children });
    }
  }

  // 2. Settings
  const logoSrc = $en ? resolveLocalImage($en('header .header__logo img').first().attr('src')) : null;
  const enAnnouncements = $en ? parseAnnouncement($en) : [];
  const arAnnouncements = $ar ? parseAnnouncement($ar) : [];
  const announcementMessages = enAnnouncements.map((msg, i) => bi(msg, arAnnouncements[i] || msg));

  const enIcons = $en ? parseTextWithIcons($en) : [];
  const arIcons = $ar ? parseTextWithIcons($ar) : [];
  const textWithIcons = enIcons.map((item, i) => ({
    icon: item.icon,
    title: bi(item.title, arIcons[i]?.title || item.title),
    text: bi(item.text, arIcons[i]?.text || item.text),
  }));

  const enNewsletter = $en ? parseNewsletter($en) : { title: '', text: '' };
  const arNewsletter = $ar ? parseNewsletter($ar) : { title: '', text: '' };

  // Extract phone/whatsapp from footer Customer Care menu if present
  let phone = '+971 58 520 0899';
  let whatsapp = 'https://wa.me/971585200899';
  for (const col of enFooterCols) {
    for (const link of col.children || []) {
      if (link.url.startsWith('https://wa.me/')) {
        whatsapp = link.url;
        if (link.title) phone = link.title;
      }
    }
  }

  const settings = {
    brand: {
      name: 'SHAGHAF HOME',
      logo: logoSrc || '/cdn/shop/files/black_logo.png',
      logo_white: null,
    },
    announcement: {
      messages: announcementMessages,
    },
    contact: {
      email: 'sales@shaghafhome.com',
      phone,
      whatsapp,
      address: null,
    },
    social: $en ? parseSocial($en) : {},
    text_with_icons: {
      items: textWithIcons,
    },
    newsletter: {
      title: bi(enNewsletter.title, arNewsletter.title),
      text: bi(enNewsletter.text, arNewsletter.text),
    },
  };

  return { menus, settings };
}
