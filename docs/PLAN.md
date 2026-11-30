# Shaghaf Home clone — plan and contracts

Goal: an exact visual and functional copy of the storefront saved in
`C:\Users\dell\Downloads\shaghafhome\website` (Shopify "Impact" theme 4.3.4, English at `/`, Arabic RTL at `/ar/`, currency AED),
rebuilt as **React (web/) + Laravel (api/)** with clean code, roles/permissions, security and tests.

This file is the contract between the 10 parallel agents. If you need to change a contract, do not; write the
proposed change in your final report instead.

## Stack

| App | Path | Stack | Local URL |
|---|---|---|---|
| API | `api/` | Laravel 13, PHP 8.3, SQLite, Sanctum (SPA cookie auth), spatie/laravel-permission 8 | http://127.0.0.1:8030 |
| Web | `web/` | React 19, Vite 8, TypeScript 7, Tailwind 4, React Router 8, TanStack Query 5, i18next, Swiper, DOMPurify, Vitest | http://localhost:5180 |

- Run: `php api/artisan serve --host=127.0.0.1 --port=8030` and `npm --prefix web run dev`.
- Vite proxies `/api`, `/sanctum`, `/storage` to the API, so the SPA and API are one origin (cookies just work).
- Composer: `php C:\laragon\bin\composer\composer.phar`. Media: `web/public/cdn/**` is a copy of the reference
  `cdn/` folder (git-ignored, recreate with `tools/sync-assets.sh`). Image URLs in data are root paths like
  `/cdn/shop/products/110-marble-tray-360260.jpg`. Uploaded images live on the `public` disk and are `/storage/...`.
- Do NOT add packages unless your brief allows it. Do NOT run git commit/checkout/reset/stash (the lead commits).

## Skills (read the ones for your area before coding; they are mandatory)

`.agents/skills/` (same files in `.claude/skills/`):
- Laravel: `laravel-best-practices`, `laravel-patterns`, `laravel-specialist`, `laravel-tdd`,
  `laravel-security`, `laravel-owasp-security`, `laravel-permission-development`
- React: `vercel-react-best-practices`, `vercel-composition-patterns`, `react-vite-best-practices`,
  `tanstack-query-best-practices`, `tailwind-design-system`

## Clean code rules (both apps)

- Laravel: thin controllers; validation in FormRequests; authorization in Policies/permission middleware;
  output through API Resources; business logic in `app/Actions/*` (single `handle()` method) or `app/Services/*`;
  enums in `app/Enums`; `declare(strict_types=1)`; typed properties/returns; `$fillable` on every model;
  eager-load to avoid N+1; Pest/PHPUnit feature tests for every endpoint; run `vendor/bin/pint` on your files.
- React: feature folders; function components; no `any`; data via TanStack Query hooks; no fetch in components;
  server state in Query, UI state local; composition over boolean props; accessible markup (labels, alt, focus,
  keyboard for drawers/menus); logical CSS properties (`ms-`, `pe-`, `start-`) so RTL works; lazy routes;
  `dangerouslySetInnerHTML` only through `sanitizeHtml()` (`web/src/lib/sanitize.ts`, DOMPurify).
- Text is never hard-coded in JSX: UI strings go in i18n namespaces, content comes from the API.

## Localization

- URL prefix decides the locale: `/...` = `en` (LTR), `/ar/...` = `ar` (`dir="rtl"`, `lang="ar"`).
- The web client sends `Accept-Language: en|ar`. The API middleware `SetLocale` sets `app()->setLocale()`.
- Translatable DB columns are JSON `{"en": "...", "ar": "..."}` (trait `App\Models\Concerns\HasTranslations`,
  `$translatable = [...]`, `->translate('title')` falls back to `en`). Storefront resources return plain strings in
  the current locale; admin resources return the full `{en, ar}` objects.
- Web i18n: `web/src/i18n/index.ts` loads every `web/src/i18n/locales/{en,ar}/<namespace>.json` with
  `import.meta.glob`. Each feature owns its own namespace file (`home`, `catalog`, `cart`, `account`, `content`, `admin`);
  `common` belongs to the foundation agent.

## Database (owner: A2)

All money is integer **minor units (fils)**, currency `AED`. Translatable = JSON `{en, ar}`.

- `collections`: id, handle (unique), title*, description* (html, null), image (string null), sort_order, is_published, seo (json null), timestamps
- `products`: id, handle (unique), title*, description* (html, null), vendor, product_type, price, compare_at_price (null),
  stock (int), sku (null), status (`draft|active|archived`), tags (json), seo (json null), timestamps, soft deletes
- `product_images`: id, product_id, path, alt* (null), position
- `product_variants`: id, product_id, title*, sku, price, compare_at_price, stock, options (json), position
- `collection_product`: collection_id, product_id, position (pk both)
- `reviews`: id, product_id, user_id (null), author_name, rating (1-5), title, body, is_published, timestamps
- `pages`: id, handle (unique per type), type (`page|policy`), title*, body* (html), is_published, seo, timestamps
- `blog_posts`: id, handle (unique), title*, excerpt*, body* (html), image, author, published_at, timestamps
- `menus`: id, handle (unique: `main-menu`, `footer`, `footer-legal`...), items (json tree `{title*, url, children[]}`)
- `home_sections`: id, type, position, is_visible, settings (json, translatable strings inside are `{en, ar}`)
- `settings`: key (unique), value (json) — `announcement` (messages*), `contact` (email, phone, whatsapp, address*),
  `social` (instagram, tiktok, facebook, ...), `text_with_icons` (items: icon, title*, text*), `newsletter` (title*, text*),
  `brand` (logo, logo_white, name)
- `carts`: id, token (uuid unique), user_id (null), timestamps; `cart_items`: id, cart_id, product_id, variant_id (null), quantity
- `orders`: id, number (unique, `SH-100001`), user_id (null), email, phone, status (`pending|confirmed|shipped|delivered|cancelled`),
  payment_method (`cod`), subtotal, shipping, total, shipping_address (json), notes, timestamps
- `order_items`: id, order_id, product_id (null), title, variant_title (null), unit_price, quantity, line_total
- `form_submissions`: id, type (`contact|complaint|careers|influencer|newsletter`), name, email, phone, payload (json),
  ip, user_agent, handled_at (null), timestamps
- `users`: default + phone (null). Traits: `HasApiTokens`, `HasRoles`, `Notifiable`.

Models (namespace `App\Models`): `Collection` (name clash with Laravel Collection: import as needed), `Product`,
`ProductImage`, `ProductVariant`, `Review`, `Page`, `BlogPost`, `Menu`, `HomeSection`, `Setting`, `Cart`, `CartItem`,
`Order`, `OrderItem`, `FormSubmission`, `User`. Every model has a factory.

## Roles and permissions (owner: A3)

Guard `web`. Roles: `super-admin` (all, via `Gate::before`), `admin`, `catalog-manager`, `order-manager`,
`content-editor`, `support`, `customer` (default on register).
Permissions: `dashboard.view`, `products.view|create|update|delete`, `collections.view|create|update|delete`,
`reviews.moderate`, `pages.view|create|update|delete`, `blog.view|create|update|delete`, `menus.update`,
`settings.update`, `home.update`, `orders.view|update`, `forms.view|update`, `users.view|update`, `roles.manage`.
Admin routes: `auth:sanctum` + `permission:<name>` middleware AND a Policy check in the controller.

## Security baseline (owner: A3, everyone follows)

Sanctum SPA cookie auth (`statefulApi()`), CSRF via `/sanctum/csrf-cookie` + `X-XSRF-TOKEN`; CORS only `FRONTEND_URL`
with credentials; named rate limiters `api` (120/min), `auth` (5/min per email+ip), `forms` (5/min per ip),
`checkout` (10/min); `SecurityHeaders` middleware (CSP for the API, `X-Content-Type-Options`, `Referrer-Policy`,
`X-Frame-Options`, `Permissions-Policy`); `Password::defaults()`; session regenerate on login; no secrets in code;
uploads: images only (`jpg,jpeg,png,webp`), max 5 MB, random names, `public` disk; HTML from the DB sanitized on the
client; never trust prices from the client (always recompute from DB); order/cart ownership checked by policy/token.

## HTTP API (prefix `/api/v1`, JSON, `{data: ...}`; paginated adds `meta` + `links`; errors = Laravel default)

Auth (A3): `POST auth/register`, `POST auth/login`, `POST auth/logout`, `GET auth/me`, `POST auth/forgot-password`,
`POST auth/reset-password`, `PUT auth/profile`, `PUT auth/password`.
Storefront (A4, public): `GET settings`, `GET menus/{handle}`, `GET home`, `GET collections`,
`GET collections/{handle}?sort=manual|best-selling|title-asc|title-desc|price-asc|price-desc|created-desc|created-asc&page=&per_page=&filter[availability]=in|out&filter[price_min]=&filter[price_max]=`,
`GET products/{handle}`, `GET products/{handle}/reviews`, `POST products/{handle}/reviews` (throttle forms),
`GET search?q=&page=`, `GET search/suggest?q=` (products 6, collections 3, pages 3), `GET pages/{handle}`,
`GET policies/{handle}`, `GET blogs/news/articles`, `GET blogs/news/articles/{handle}`.
Commerce (A5): cart identified by header `X-Cart-Token` (uuid created by the API and returned in `data.token`):
`GET cart`, `POST cart/items {product_id, variant_id?, quantity}`, `PATCH cart/items/{id} {quantity}`,
`DELETE cart/items/{id}`, `DELETE cart`, `POST checkout` (COD; guest or user; throttle checkout) → Order,
`GET account/orders`, `GET account/orders/{number}` (auth), `POST forms/{type}` (throttle forms; honeypot field `website`).
Admin (prefix `admin`, auth + permission):
- A2: `products` CRUD (+ `products/{id}/images` upload/delete/reorder), `collections` CRUD (+ attach products),
  `reviews` (index, update is_published, delete), `pages` CRUD, `blog-posts` CRUD, `menus/{handle}` show/update,
  `settings/{key}` show/update, `home-sections` index/update/reorder.
- A3: `users` index/show/update(roles), `roles` index/update(permissions), `permissions` index.
- A5: `dashboard` (stats: orders today/month, revenue, top products, latest orders), `orders` index/show/update(status),
  `form-submissions` index/show/update(handled).

### Resource shapes (TypeScript, implemented in `web/src/lib/api/types.ts` by A6; API must match)

```ts
type Money = { amount: number; currency: 'AED' }               // minor units
type Image = { url: string; alt: string | null }
type ProductCard = { id: number; handle: string; title: string; vendor: string | null; price: Money;
  compare_at_price: Money | null; available: boolean; images: Image[] /* first 2 */;
  rating: { average: number; count: number } }
type Variant = { id: number; title: string; sku: string | null; price: Money; compare_at_price: Money | null;
  available: boolean; options: Record<string, string> }
type Product = ProductCard & { description_html: string | null; product_type: string | null; tags: string[];
  images: Image[]; variants: Variant[]; collections: { handle: string; title: string }[]; related: ProductCard[] }
type Collection = { id: number; handle: string; title: string; description_html: string | null; image: Image | null; products_count: number }
type CollectionWithProducts = Collection & { products: Paginated<ProductCard> }
type Paginated<T> = { data: T[]; meta: { current_page: number; last_page: number; per_page: number; total: number } }
type MenuItem = { title: string; url: string; children: MenuItem[] }
type Settings = { brand: { name: string; logo: string; logo_white: string | null }; announcement: { messages: string[] };
  contact: { email: string; phone: string; whatsapp: string | null; address: string | null };
  social: Record<string, string>; text_with_icons: { icon: string; title: string; text: string }[];
  newsletter: { title: string; text: string } }
type HomeSection = { id: number; type: HomeSectionType; settings: Record<string, unknown>;
  products?: ProductCard[]; collections?: Collection[]; posts?: BlogPostCard[] }
type BlogPostCard = { id: number; handle: string; title: string; excerpt: string | null; image: Image | null; published_at: string; author: string | null }
type BlogPost = BlogPostCard & { body_html: string }
type Page = { handle: string; title: string; body_html: string; seo: { title: string | null; description: string | null } }
type Review = { id: number; author_name: string; rating: number; title: string | null; body: string; created_at: string }
type CartItem = { id: number; product: ProductCard; variant: Variant | null; quantity: number; unit_price: Money; line_total: Money }
type Cart = { token: string; items: CartItem[]; item_count: number; subtotal: Money }
type Order = { number: string; status: string; payment_method: 'cod'; email: string; phone: string;
  items: { title: string; variant_title: string | null; quantity: number; unit_price: Money; line_total: Money }[];
  subtotal: Money; shipping: Money; total: Money; shipping_address: Record<string, string>; created_at: string }
type User = { id: number; name: string; email: string; phone: string | null; roles: string[]; permissions: string[] }
```

### Home section types (data by A1, served by A4, rendered by A7)

`GET home` returns visible sections ordered by `position`; strings in `settings` are localized; the API resolves
handles into `products` / `collections` / `posts`.
- `slideshow` `{slides:[{image, mobile_image, heading, subheading, button_text, button_url}]}`
- `collection_list` `{title, collection_handles[]}` → `collections`
- `featured_collection` `{title, subheading, collection_handle, limit, view_all_text, view_all_url}` → `products`
- `image_with_text` `{image, heading, text, button_text, button_url, image_position: 'start'|'end'}`
- `scrolling_text` `{items: string[]}`
- `hot_spots` `{image, heading, spots:[{x, y, product_handle}]}` → `products`
- `shop_the_look` `{heading, looks:[{image, spots:[{x, y, product_handle}]}]}` → `products`
- `images_with_text_scrolling` `{items:[{image, heading, text}]}`
- `revealed_image_on_scroll` `{image, heading, text, button_text, button_url}`
- `blog_posts` `{title, limit}` → `posts`
- `faq` `{title, items:[{question, answer}]}`
- `rich_text` `{heading, text, button_text, button_url}` (fallback for custom blocks)
A1 maps every reference section (including the custom `1757...` ids) to one of these in reference order and records
the mapping in `docs/home-sections.md`. A7 renders unknown types as nothing (never crash).

## Web routes (owner of router: A6)

`/`, `/collections`, `/collections/:handle`, `/products/:handle`, `/collections/:c/products/:handle`, `/search`, `/cart`,
`/checkout`, `/checkout/thank-you/:number`, `/account/login`, `/account/register`, `/account/forgot-password`,
`/account/reset-password`, `/account`, `/account/orders/:number`, `/pages/contact`, `/pages/:handle`, `/policies/:handle`,
`/blogs/news`, `/blogs/news/:handle`, `/admin/*`, `*` (404) — and all of them again under `/ar`.

Route modules (default exports, lazy-loaded by `web/src/app/router.tsx`):
- A7 `features/home/HomePage.tsx`
- A8 `features/catalog/CollectionsPage.tsx`, `CollectionPage.tsx`, `ProductPage.tsx`, `SearchPage.tsx`
- A9 `features/cart/CartPage.tsx`, `features/checkout/CheckoutPage.tsx`, `features/checkout/ThankYouPage.tsx`,
  `features/account/LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`,
  `AccountPage.tsx`, `OrderPage.tsx`, `features/content/ContactPage.tsx`, `StaticPage.tsx`, `PolicyPage.tsx`,
  `BlogPage.tsx`, `ArticlePage.tsx`
- A10 `features/admin/AdminApp.tsx` (owns its nested routes, its own layout, no storefront header/footer)
- A6 `features/errors/NotFoundPage.tsx`

### Shared web modules (owner A6; others import, never edit)

- `lib/api/client.ts` — axios instance `api` (baseURL `/api/v1`, `withCredentials`, `withXSRFToken`,
  `Accept-Language` from current locale, `X-Cart-Token` from localStorage key `shaghaf_cart_token`), `ensureCsrf()`.
- `lib/api/types.ts` — the types above. `lib/money.ts` `formatMoney(m: Money, locale)`. `lib/sanitize.ts` `sanitizeHtml()`.
- `lib/locale.ts` — `useLocale()` → `{ locale, dir, localizePath(path) }`; `<LocalizedLink to>`.
- `lib/queries/storefront.ts` — `useSettings()`, `useMenu(handle)` (used by layout).
- `components/ui/*` — `Button`, `IconButton`, `Input`, `Textarea`, `Select`, `Checkbox`, `Drawer`, `Modal`,
  `Spinner`, `Price`, `Rating`, `ResponsiveImage`, `Badge`, `Accordion`, `Pagination`, `Breadcrumbs`, `Icon` (inline SVG set
  copied from the reference theme), `QuantitySelector`.
- `components/product/ProductCard.tsx` (props `{ product: ProductCard }`, exact Impact card: 2 images hover swap,
  sale badge, price, rating stars, quick add button calling `useAddToCart()`), `ProductGrid.tsx`, `ProductCarousel.tsx`.
- `components/layout/*` — `StoreLayout` (announcement bar, sticky header with mega menu, mobile menu, search drawer,
  cart drawer, footer, text-with-icons, WhatsApp float, privacy banner), `Seo` (sets `document.title` + meta).
- Cart hooks are owned by A9 at `features/cart/hooks.ts` with exactly:
  `useCart(): UseQueryResult<Cart>`, `useAddToCart()`, `useUpdateCartItem()`, `useRemoveCartItem()` (mutations),
  and `features/cart/CartDrawerContent.tsx` (default export, rendered inside A6's `Drawer`). `useCartDrawer()` (open/close
  state) is A6's `components/layout/cart-drawer-store.ts`.
- Auth hooks are owned by A9 at `features/account/hooks.ts`: `useMe()`, `useLogin()`, `useLogout()`, `useRegister()`.
  A10 imports `useMe()` for permission checks.

## Agents and file ownership

| # | Agent | Owns |
|---|---|---|
| A1 | Data extraction + seeders | `tools/extract/**`, `api/database/data/**`, `api/database/seeders/*` except A3's two, `docs/home-sections.md` |
| A2 | Schema, models, admin catalog/content API | `api/database/migrations/*` (new), `api/app/Models/**`, `api/database/factories/**`, `api/app/Enums/**`, `api/app/Http/Controllers/Admin/{Product,ProductImage,Collection,Review,Page,BlogPost,Menu,Setting,HomeSection}Controller.php`, matching Requests/Resources under `Admin/`, `api/app/Policies/*` for those models, `api/tests/Feature/Admin/Catalog*` |
| A3 | Auth, RBAC, security | `api/routes/api/auth.php`, `api/bootstrap/app.php`, `api/config/{cors,sanctum,permission,auth}.php`, `api/app/Http/Middleware/**`, `api/app/Providers/AppServiceProvider.php`, `api/app/Http/Controllers/Auth/**`, `Admin/{User,Role,Permission}Controller.php`, `api/database/seeders/{RolesAndPermissionsSeeder,AdminUserSeeder}.php`, `api/tests/Feature/{Auth,Security,Admin/Users}*` |
| A4 | Storefront API | `api/routes/api/storefront.php`, `api/app/Http/Controllers/Storefront/**`, `api/app/Http/Resources/Storefront/**`, `api/app/Http/Requests/Storefront/**`, `api/app/Queries/**`, `api/tests/Feature/Storefront/**` |
| A5 | Commerce API + admin orders/forms/dashboard | `api/routes/api/commerce.php`, `api/routes/api/admin.php` (registers ALL admin routes, controllers from A2/A3/A5), `api/app/Http/Controllers/Commerce/**`, `Admin/{Dashboard,Order,FormSubmission}Controller.php`, `api/app/Actions/**`, `api/app/Http/{Requests,Resources}/Commerce/**`, `api/tests/Feature/Commerce/**` |
| A6 | Web foundation + layout | `web/src/{main.tsx,app/**,lib/**,components/**,i18n/index.ts,i18n/locales/*/common.json,styles/**,features/errors/**}`, `web/index.html`, `web/src/index.css` |
| A7 | Home page | `web/src/features/home/**`, `web/src/i18n/locales/*/home.json` |
| A8 | Catalog, product, search | `web/src/features/catalog/**`, `web/src/i18n/locales/*/catalog.json` |
| A9 | Cart, checkout, account, content pages, blog | `web/src/features/{cart,checkout,account,content}/**`, `web/src/i18n/locales/*/{cart,account,content}.json` |
| A10 | Admin dashboard (React) | `web/src/features/admin/**`, `web/src/i18n/locales/*/admin.json` |

Admin controllers from A2/A3 live in `App\Http\Controllers\Admin`; A5 wires them in `routes/api/admin.php` using exactly
the names in the table above (resource controllers, `apiResource` method names).

## Done means

- API: `php artisan migrate:fresh --seed` works; `php artisan test` green; `vendor/bin/pint --test` clean.
- Web: `npm run build` (tsc + vite) and `npm test` green; every page visually matches the reference at 1440px and
  390px, in EN and AR (RTL).
