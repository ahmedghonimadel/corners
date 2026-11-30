# Polish round — A6 (header and global layout)
Read AGENTS.md, docs/PLAN.md and docs/agents/_common.md. Same ownership as before (A6 row). Skills: tailwind-design-system, vercel-react-best-practices.
The app runs: API http://127.0.0.1:8030, web http://localhost:5180, reference copy http://127.0.0.1:8099 (do not stop these servers).

The lead compared the clone with the reference at 1440px and 800px. Fix these differences so they match the reference
(read the header/announcement markup in website/index.html and the rules in website/cdn/shop/t/20/assets/theme.css and
the inline style blocks of index.html for the exact values):
1. Announcement bar: reference has a light cream background with dark text (check `--announcement-bar` / section colors in index.html); the clone is black with white text. Match colors, height, font size, letter spacing, marquee speed.
2. Header layout: match the reference logo position and size (`--header-logo-width: 100px`, `--header-logo-height: 59px`), the nav alignment, and the icon group order (currency/country selector, search, account, cart).
3. Header background: the reference header on the home page is NOT a dark transparent overlay in the saved state; it is solid white with dark text above the slideshow. Make the clone match (keep the sticky behavior).
4. Breakpoint: at 800px wide the reference collapses the desktop nav into the hamburger (mobile menu) with the logo centered; the clone keeps the full nav and it overlaps the logo. Use the same breakpoint the theme uses for `.header__primary-nav` vs the hamburger.
5. Privacy (cookie) banner: match the reference position/size/style, and keep it from covering section headings on load (reference shows it as a small bottom-start card).
6. Do not change `.section-stack` grid-template-columns (the lead fixed an RTL overflow there).
Verify: npm run build and npm test in web/. Write a short report with what changed.
