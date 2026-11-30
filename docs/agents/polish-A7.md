# Polish round — A7 (home page)
Read AGENTS.md, docs/PLAN.md and docs/agents/_common.md. Same ownership as before (A7 row: web/src/features/home/**). Skills: tailwind-design-system, vercel-react-best-practices.
The app runs: API http://127.0.0.1:8030, web http://localhost:5180, reference copy http://127.0.0.1:8099 (do not stop these servers).

Differences the lead found at 1440px and 800px; fix them to match website/index.html and its theme CSS exactly:
1. Slideshow height: the reference slide is noticeably shorter (it follows the slide image aspect ratio / the section's height setting in index.html); the clone is taller. Match the height rule at desktop and mobile.
2. Slideshow controls: the reference shows only the dots/progress indicator at the bottom center; the clone also shows prev/next arrow buttons. Match the reference controls and their position.
3. Walk every remaining home section top to bottom against the reference (spacing between sections, heading sizes, "View all" link style, product carousel columns per breakpoint, scrolling text, hot spots, shop the look, image reveal, blog posts, FAQ) and fix differences you can verify from the markup/CSS.
4. Keep RTL working (/ar): no horizontal overflow (document.documentElement.scrollWidth must equal the viewport width).
Verify: npx tsc -b and npx vitest run src/features/home. Write a short report with what changed.
