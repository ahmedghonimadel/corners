import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, writeDataJson } from './lib/utils.mjs';
import { extractCatalog } from './extractors/catalog.mjs';
import { extractNavigationAndSettings } from './extractors/navigation.mjs';
import { extractPages, extractBlogPosts, extractReviews } from './extractors/content.mjs';
import { extractHomeSections } from './extractors/home.mjs';

function buildHomeSectionsMarkdown(mappings) {
  const lines = [
    '# Home sections mapping',
    '',
    'Reference `index.html` (`<main>`) section order mapped to `HomeSectionType` enum values in `api/app/Enums/HomeSectionType.php`.',
    '',
    '| # | Reference section ID | Type | Visible | Notes |',
    '|---|---|---|---|---|',
  ];

  for (const m of mappings) {
    lines.push(
      `| ${m.position} | \`${m.reference_id}\` | \`${m.type}\` | ${m.is_visible ? 'yes' : 'no'} | ${m.notes} |`
    );
  }

  lines.push('');
  return lines.join('\n');
}

function main() {
  const { collections, products } = extractCatalog();
  const { menus, settings } = extractNavigationAndSettings();
  const pages = extractPages();
  const blogPosts = extractBlogPosts();
  const reviews = extractReviews(products);
  const { sections: homeSections, mappings } = extractHomeSections();

  // Compute product ratings from extracted reviews when product has no badge rating
  const reviewsByHandle = new Map();
  for (const r of reviews) {
    if (!r.product_handle) continue;
    if (!reviewsByHandle.has(r.product_handle)) {
      reviewsByHandle.set(r.product_handle, []);
    }
    reviewsByHandle.get(r.product_handle).push(r.rating);
  }

  for (const p of products) {
    if ((!p.rating || p.rating.count === 0) && reviewsByHandle.has(p.handle)) {
      const ratings = reviewsByHandle.get(p.handle);
      const sum = ratings.reduce((acc, v) => acc + v, 0);
      p.rating = {
        average: Math.round((sum / ratings.length) * 100) / 100,
        count: ratings.length,
      };
    }
  }

  // Write all 8 JSON files into api/database/data/
  writeDataJson('collections.json', collections);
  writeDataJson('products.json', products);
  writeDataJson('menus.json', menus);
  writeDataJson('settings.json', settings);
  writeDataJson('pages.json', pages);
  writeDataJson('blog_posts.json', blogPosts);
  writeDataJson('home_sections.json', homeSections);
  writeDataJson('reviews.json', reviews);

  // Write docs/home-sections.md
  const docsPath = path.join(REPO_ROOT, 'docs/home-sections.md');
  fs.writeFileSync(docsPath, buildHomeSectionsMarkdown(mappings), 'utf8');

  // Assert no stray https://shaghafhome.com image or internal URLs in catalog/home/settings/menus/blog
  const filesToCheck = [
    'collections.json',
    'products.json',
    'menus.json',
    'settings.json',
    'pages.json',
    'blog_posts.json',
    'home_sections.json',
    'reviews.json',
  ];
  let strayCount = 0;
  for (const f of filesToCheck) {
    const raw = fs.readFileSync(path.join(REPO_ROOT, 'api/database/data', f), 'utf8');
    const matches = raw.match(/https?:\/\/(?:www\.)?shaghafhome\.com/gi) || [];
    if (matches.length > 0) {
      strayCount += matches.length;
      console.warn(`WARNING: ${f} contains ${matches.length} shaghafhome.com URL(s)`);
    }
  }

  const linkedReviews = reviews.filter((r) => r.product_handle !== null).length;
  console.log('Extraction complete:');
  console.log(`  collections:   ${collections.length}`);
  console.log(`  products:      ${products.length}`);
  console.log(`  menus:         ${menus.length}`);
  console.log(`  settings keys: ${Object.keys(settings).length}`);
  console.log(`  pages:         ${pages.length}`);
  console.log(`  blog_posts:    ${blogPosts.length}`);
  console.log(`  home_sections: ${homeSections.length}`);
  console.log(`  reviews:       ${reviews.length} (linked to products: ${linkedReviews})`);
  console.log(`  stray URLs:    ${strayCount}`);
}

main();
