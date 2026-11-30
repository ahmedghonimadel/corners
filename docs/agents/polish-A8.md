# Polish round — A8 (collection and product pages)
Read AGENTS.md, docs/PLAN.md and docs/agents/_common.md. Same ownership as before (A8 row: web/src/features/catalog/**). Skills: tailwind-design-system, vercel-react-best-practices, tanstack-query-best-practices.
The app runs: API http://127.0.0.1:8030, web http://localhost:5180, reference copy http://127.0.0.1:8099 (do not stop these servers).

Differences the lead found at 1440px; fix them to match website/collections/lighting/index.html and the theme CSS:
1. Collection page layout: at desktop the reference shows a left (start) sidebar with the filters always visible (In stock only toggle, Price, Product type) and a 3-column product grid; the clone uses a filter drawer button and 4 columns. Match the reference: sidebar on desktop, drawer on mobile, same columns per breakpoint, same "Filters" / "Sort by" toolbar.
2. Add the Product type filter the reference has (filter[product_type]); the API does not support it yet, so build the UI against `filter[product_type]=<value>` and list it in your report as an API change the lead must add.
3. Collection banner/title block: match the reference title size and spacing.
4. Product page: compare with the Impact product layout rules in the theme CSS (gallery width ratio, sticky info column, price and badge styles) and fix differences.
Verify: npx tsc -b and npx vitest run src/features/catalog. Write a short report with what changed.
