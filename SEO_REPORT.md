# SEO report

Date: 2026-12-10, updated 2026-12-12 (rename to UsePDFTools, primary domain `https://usepdftools.online`). Stack: Vite + React 19, prerendered to static HTML at build time, hosted on Cloudflare Pages (and optionally Vercel).
**Results marked "measured" were produced by the tools named. Anything marked "hypothesis" or "target" is not a measurement.**

## 1. Starting point (audit)

What already worked:
- Every route was prerendered to static HTML. Content, headings, links and metadata were in the initial HTML, not rendered only by JavaScript.
- Each page already had a unique title, description and self-referencing canonical. Open Graph and Twitter tags, BreadcrumbList and WebApplication JSON-LD were present.
- There was a real 404 status, a sitemap, robots.txt, a strict CSP, and tool code split per route with heavy engines lazy-loaded.

Problems found and fixed:

| Problem | Impact | Fix |
|---|---|---|
| Brand inconsistency: the site called itself "EverythingTool" while the product was Toolnest | Confusing brand signals for users and search engines | Renamed everywhere: UI, titles, JSON-LD, manifest, share images, docs. On 2026-12-12 the brand became **UsePDFTools** (see §12) |
| Default canonical domain `everythingtool.pages.dev` was wrong | Canonicals and sitemap pointed at a domain that isn't the site | Default became `https://usetoolnest.pages.dev`, and is now `https://usepdftools.online` (see §12); `VITE_SITE_URL` overrides it |
| The Vercel build derived its canonical URL from the Vercel domain | Two copies of the site, each claiming to be canonical (duplicate content) | Every deployment points canonicals at the one primary domain |
| Sitemap `lastmod` was the build date for every URL | Misleading freshness signal; search engines learn to ignore it | `lastmod` comes from content dates in the registry and guides (`added`, `updated`, `published`, `PAGES_UPDATED`) |
| Preview deployments indexable | A risk of half-finished copies being indexed | Vercel previews (`VERCEL_ENV`), and Cloudflare branches when `PRODUCTION_BRANCH` is set, get `noindex` meta, `X-Robots-Tag` (Cloudflare) and an empty sitemap |
| Category pages had one sentence | Thin landing pages | Introductions, a "which tool do you need" section, guides, and links to other categories |
| Tool pages lacked use cases; several had only 1–2 FAQs | Less helpful content for long-tail queries | Use cases for all 21 tools; extra FAQs for the 8 thinnest pages (content checked against the code) |
| No Organization, FAQPage, Article or CollectionPage structured data | Weaker entity and page understanding | Added, built from visible content only (see §5) |
| No site FAQ, guides or contact page | Fewer helpful pages, weaker trust | `/faq`, `/guides` (5 articles), `/contact` (only when a contact method is configured) |
| Homepage H1 "Every tool you need. One place." | Vague for search intent | H1 "Free online tools for everyday tasks" plus a one-sentence description. Tools still come first |
| No Search Console or Bing verification support | Manual HTML editing needed | `VITE_GOOGLE_SITE_VERIFICATION`, `VITE_BING_SITE_VERIFICATION` |
| No automated SEO regression checks | Regressions would go unnoticed | `scripts/seo-check.mjs` runs on every build and fails it on errors |
| Five titles over about 60 characters plus brand | Truncated in results | Shortened |

## 2. What was implemented

- **Brand:** UsePDFTools everywhere, with regenerated Open Graph images (`public/og/*.png`, one per tool plus a default) and icons.
- **Metadata** (`src/lib/seo.ts`):
  - title, description, self-referencing canonical, `robots` (with `max-image-preview:large`);
  - Open Graph (type, site_name, locale, image with size and alt), Twitter card with image alt;
  - `article:published_time` and `article:modified_time` on guides;
  - verification tags on the homepage.
- **Structured data** (all from visible content):
  - Homepage: WebSite (with SearchAction pointing at the real `/tools?q=` filter) and Organization.
  - Tools: BreadcrumbList, WebApplication (free Offer, no ratings) and FAQPage.
  - Categories and the guides index: CollectionPage with ItemList.
  - Guides: Article.
  - Others: FAQPage on `/faq`, AboutPage, ContactPage, and BreadcrumbList on every page below the homepage.
- **Content:**
  - Use cases on every tool page.
  - Category introductions.
  - Five original guides that link to the tools they describe.
  - Site-wide FAQ.
  - Contact page (configurable).
- **Internal linking:**
  - Header: Guides.
  - Footer: every category, guides, FAQ and contact.
  - Tool pages: related tools, "All … tools" and relevant guides.
  - Category pages: guides and other categories.
  - Guides: the tools they use and other guides.
  - Homepage: every tool and every category (real `<a>` elements) and the latest guides.
  - The SEO check confirms there are no orphan pages and no broken links.
- **Technical:**
  - Sitemap with accurate dates and only canonical, indexable 200 pages.
  - robots.txt.
  - noindex on preview deployments, `/favorites` and the 404 page.
  - A real 404 status.
  - Clean URLs and trailing-slash redirects (Cloudflare Pages does this natively; `vercel.json` sets `cleanUrls` and `trailingSlash: false`).
- **Sharing:** a Share button on tools and guides. It uses the system share sheet on phones and copies the link elsewhere, with no third-party widgets.
- **Analytics** (optional, privacy-first):
  - Page views via Vercel or Cloudflare Web Analytics, as before.
  - New opt-in product events (`VITE_ANALYTICS_EVENTS=true`, Vercel): `tool_success`, `tool_error` (tool id only) and `search` (search words cleaned to 40 characters; dropped if they contain an `@` or a run of 4+ digits).
  - Files, file names, typed input and error messages are never sent.
  - The privacy page describes exactly what is enabled.
- **Accessibility:** /faq heading order fixed. Lighthouse accessibility is 100 on all measured pages.

### Files created
`SEO_REPORT.md`, `scripts/seo-check.mjs`, `src/content/guides.ts`, `src/content/faq.ts`, `src/content/dates.ts`, `src/pages/Guides.tsx`, `src/components/FaqList.tsx`, `src/components/ShareButton.tsx`, `tests/unit/seo.test.ts`.

### Files substantially modified
`src/lib/seo.ts`, `src/lib/routes.ts`, `src/lib/analytics.ts`, `scripts/platform.mjs`, `scripts/prerender.mjs`, `src/registry/{tools,categories,types}.ts`, `src/pages/{Home,ToolPage,CategoryPage,StaticPages}.tsx`, `src/App.tsx`, `src/components/{Header,Footer,SiteAnalytics,SearchCombobox}.tsx`, `src/hooks/useTask.ts`, `src/config/site.ts`, `scripts/generate-assets.mts`, and branding in many files.

### URL structure: kept on purpose
URLs stay `/<category>/<tool>` (for example `/pdf/compress`, `/image/jpg-to-png`) rather than `/tools/pdf-compressor`. The current URLs are already short, descriptive and keyword-bearing. Changing them would create redirect chains and lose any signals the site has gathered, for no measurable gain; Google treats URL words as a very minor signal. Category pages live at `/<category>`. If you ever change a URL, add a 301: create `public/_redirects` for Cloudflare (`/old /new 301`), and for Vercel add a `redirects` entry to the object `scripts/prerender.mjs` writes into `vercel.json`.

## 3. Indexable routes (55, all in the sitemap)

- **Main pages:** `/` `/tools` `/guides` `/faq` `/about` `/privacy` `/terms`, plus `/contact` once configured.
- **Categories:** `/pdf` `/image` `/file` `/text` `/developer` `/generators`
- **PDF tools:** `/pdf/merge` `/pdf/split` `/pdf/compress` `/pdf/to-jpg` `/pdf/to-png` `/pdf/jpg-to-pdf` `/pdf/png-to-pdf` `/pdf/rotate` `/pdf/organize` `/pdf/watermark` `/pdf/page-numbers` `/pdf/crop` `/pdf/protect` `/pdf/unlock`
- **Image tools:** `/image/compress` `/image/resize` `/image/convert` `/image/jpg-to-png` `/image/png-to-jpg` `/image/webp-converter`
- **Target-size pages:** `/pdf/compress-to-100kb` `/pdf/compress-to-200kb` `/pdf/compress-to-500kb` `/pdf/compress-to-1mb` `/image/resize-to-10kb` `/image/resize-to-20kb` `/image/resize-to-50kb` `/image/resize-to-100kb` `/image/resize-to-200kb`
- **Generators:** `/generators/qr-code` `/generators/wifi-qr-code`
- **Developer tools:** `/developer/json-formatter` `/developer/json-validator` `/developer/json-minifier`
- **File and text tools:** `/file/zip-creator` `/text/word-counter` `/text/character-counter`
- **Guides:** `/guides/compress-pdf-without-losing-quality` `/guides/jpg-png-webp-which-format` `/guides/get-image-under-upload-size-limit` `/guides/create-a-qr-code` `/guides/format-json-and-fix-errors`

Not indexed: `/favorites` (personal; noindex, not in the sitemap) and unknown URLs (404 status, noindex).

**Sitemap:** `https://usepdftools.online/sitemap.xml`, or your `VITE_SITE_URL` + `/sitemap.xml`. It is referenced from `robots.txt`.

## 4. Keyword targeting (hypotheses)

No keyword research tool was available, so **these are hypotheses based on search intent, not measured volumes or difficulty.** Validate them with Search Console's Performance report after a few weeks of data. Every claim used in titles ("free", "no signup", "no upload", "private") is true for every tool listed.

| Page | Primary intent (hypothesis) | Secondary variations (hypothesis) |
|---|---|---|
| /pdf/merge | merge pdf | combine pdf files, merge pdf without uploading, merge pdf free no signup |
| /pdf/split | split pdf | extract pages from pdf, separate pdf pages |
| /pdf/compress | compress pdf | reduce pdf size, compress pdf for email, shrink scanned pdf |
| /pdf/to-jpg | pdf to jpg | convert pdf page to image, pdf to jpg high quality |
| /pdf/to-png | pdf to png | pdf to png lossless |
| /pdf/jpg-to-pdf | jpg to pdf | photos to pdf, images to one pdf |
| /pdf/png-to-pdf | png to pdf | screenshots to pdf |
| /image/compress | compress image | reduce image size, compress image to 100kb, compress jpg/png/webp |
| /image/resize | resize image | resize image in pixels, resize photo for form |
| /image/convert | image converter | heic to jpg (where the browser supports it), convert to avif |
| /image/jpg-to-png | jpg to png | convert jpg to png free |
| /image/png-to-jpg | png to jpg | convert png to jpg, png to jpg with white background |
| /image/webp-converter | webp converter | jpg to webp, png to webp |
| /generators/qr-code | qr code generator | free qr code no expiry, qr code svg |
| /generators/wifi-qr-code | wifi qr code generator | share wifi password qr |
| /developer/json-formatter | json formatter | json beautifier, pretty print json |
| /developer/json-validator | json validator | find json syntax error, json lint |
| /developer/json-minifier | json minifier | minify json online |
| /file/zip-creator | create zip file online | zip files without software, zip folder online |
| /text/word-counter | word counter | count words in essay, reading time calculator |
| /text/character-counter | character counter | count characters with spaces, character limit checker |
| /pdf/compress-to-{100kb,200kb,500kb,1mb} | compress pdf to 100 kb (etc.) | pdf under 200 kb, reduce pdf size to 500kb, pdf 1mb |
| /image/resize-to-{10,20,50,100,200}kb | resize photo to 20 kb (etc.) | compress image to 50kb, signature 10kb, passport photo 20kb |
| Guides | "how to …" queries named in each title | for example "reduce photo to 100 kb", "jpg vs png vs webp", "fix invalid json" |

## 5. Structured data validation

- `scripts/seo-check.mjs` parses every JSON-LD block on every build. It checks `@context` and `@type`, confirms every FAQPage question and answer is visible on the page, and confirms that breadcrumb targets exist.
- `safeJson` escapes `<`, `>` and `&`, so the data can't break out of its script tag (unit tested).
- Not done: the Rich Results Test (needs a public URL). Run it after deploying with https://search.google.com/test/rich-results on a tool page and a guide.
- Note: Google currently shows FAQ rich results only for a small set of authoritative sites. The FAQPage markup is valid and accurate, but no rich result is expected from it.

## 6. Measured results

**Lighthouse, latest version via npx (mobile emulation, local production build via `scripts/serve.mjs`, 2026-12-10). Measured.**

| Page | Perf | A11y | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| / | 100 | 100 | 100 | 100 | 1.4 s | 40 ms | 0.031 |
| /pdf | 100 | 100 | 100 | 100 | 1.1 s | 50 ms | 0 |
| /pdf/compress | 100 | 100 | 100 | 100 | 1.1 s | 70 ms | 0 |
| /image/compress | 100 | 100 | 100 | 100 | 1.1 s | 60 ms | 0 |
| /guides/compress-pdf-without-losing-quality | 100 | 100 | 100 | 100 | 1.1 s | 40 ms | 0.002 |
| /faq | 100 | 100 (98 before the heading fix) | 100 | 100 | 1.1 s | 10 ms | 0.005 |

INP can only be measured with real users. Watch it in Search Console → Core Web Vitals once there is traffic. Lab results on a local server are not field data.

**SEO check (every build). Measured:** 40 pages, 39 indexable, 39 sitemap URLs. No duplicate titles or descriptions, no broken links, no orphans, 0 warnings.

**Tests. Measured:** 52 unit tests and 49 end-to-end tests (desktop and mobile Chromium) pass. All tools are exercised with real output checks, plus direct navigation, 404 status, sitemap and robots, guides, categories, FAQ and sharing.

## 7. Google Search Console

**Done** for `https://usepdftools.online` (verified by the site owner).

- A Search Console **change of address** from `usetoolnest.pages.dev` to `usepdftools.online` was submitted on 2026-12-12.
- Sitemap: `https://usepdftools.online/sitemap.xml`.
- Next: use **URL Inspection** on the homepage and one tool page and request indexing if needed. After a few weeks, review **Performance** (queries, pages) and **Core Web Vitals**.
- The verification token, if used, is the build variable `VITE_GOOGLE_SITE_VERIFICATION` in Cloudflare Pages (Settings → Variables). No token is stored in the code.

## 8. Bing Webmaster Tools

**Done** for `https://usepdftools.online` (set up by the site owner). Its sitemap is `https://usepdftools.online/sitemap.xml`. A meta-tag token, if used, goes in `VITE_BING_SITE_VERIFICATION`.

## 9. Adding a new tool (SEO checklist)

1. Add the processing logic, UI and tests (see ARCHITECTURE.md).
2. Add one entry in `src/registry/tools.ts`:
   - `slug`, `name`, `description`, `intro`, `keywords` (used by on-site search);
   - `seo.title` (≤ 56 characters: " | UsePDFTools" is appended automatically and the SEO check warns above 70), `seo.description` (70–170 characters, unique);
   - `howTo`, `useCases`, `faq` (true statements only), `related` (existing tool ids), `added` (today's date).
3. Run `npm run assets` for its share image, then `npm run build`. Metadata, breadcrumbs, structured data, sitemap entry, category placement, homepage tile and related links follow automatically. The SEO check fails the build on duplicate titles, broken links, orphans or invalid structured data.
4. When you meaningfully change a tool's page, set `updated` so the sitemap's `lastmod` changes.
5. If you change any URL, add a permanent redirect.

## 10. Target-size pages

Searches such as "compress pdf to 100 kb" or "resize photo to 20 kb" (common for Indian exam, job and government forms) ask for one exact result. Each of these pages opens the real compressor with that limit already set, so the page does exactly what was searched:

- **PDF:** a new "Target size" mode in Compress PDF. It tries lossless optimisation first, so text stays selectable if that is enough. Otherwise it binary-searches 12 resolution and quality steps for the sharpest result that fits, and says so if nothing fits. 1 KB counts as 1000 bytes, so the result meets limits measured either way.
- **Images:** the existing "Maximum file size" option, preset to JPG. The search now reduces pixel dimensions before dropping JPEG quality below 40%, which gives far sharper small photos.
- **Content:** each page has size-specific use cases and FAQ answers. No page claims a particular form's exact rules.
- **Links:** the pages are linked from their main tool ("Compress to a common size limit"), from each other, and from the category pages, All tools and the homepage. They are not shown as separate tiles.
- **Adding a size:** add one entry to `pdfSizes` or `imageSizes` at the end of `src/registry/tools.ts`, then run `npm run assets`.
- **Tests (measured):** a 2-page scanned PDF (over 300 KB) came out under 100,000 bytes with 2 pages. A 1600×1200 photo came out as a JPG under 20,000 bytes. A text PDF on the 1 MB page stayed lossless.

## 11. Remaining issues and recommendations

- **Custom domain:** done. `https://usepdftools.online` is the primary domain (see §12).
- **Contact page:** it is hidden until you set `VITE_CONTACT_EMAIL` or `VITE_REPO_URL`/`VITE_FEEDBACK_URL`. A visible contact method strengthens trust.
- **"Popular tools" from real usage:** there is no usage data yet, so the homepage shows every tool rather than a made-up "popular" list. Once analytics has data, the `popular` flags in the registry can be set from it.
- **Product events** need a Vercel plan that records custom events; Cloudflare Web Analytics has no custom events.
- **Cloudflare previews:** set `PRODUCTION_BRANCH` to your production branch name to also noindex branch builds at build time. Cloudflare already sends noindex on preview URLs.
- **Content growth:** the next guides should match new tools, for example a password generator guide once that tool exists. Don't publish guides for tools that don't exist.
- **Guides use the default share image.** Per-guide images can be generated the same way as tool images if guides get shared a lot.
- **Cross-browser:** automated tests run on Chromium only; Firefox and Safari still need checking.
- **Backlinks and distribution** are outside the code. Listing UsePDFTools on directories of privacy-friendly or open-source tools, and answering questions where a tool genuinely helps, is the honest way to build them.

## 12. Domain and redirects (2026-12-12)

- **Primary domain:** `https://usepdftools.online` (Cloudflare Pages, production branch `develop`). It is the default `VITE_SITE_URL`, so canonicals, `og:url`, JSON-LD (WebSite, Organization, SearchAction), the sitemap and robots.txt all use it.
- **Redirects:** `usetoolnest.pages.dev`, `usepdftools.info` and the `www` hostname send a 301 to `https://usepdftools.online` at Cloudflare, with the path kept. There are no redirects in the code.
- **Brand:** renamed from Toolnest to UsePDFTools. URL paths and the browser storage keys (`et:favorites`, `et:recent`, `et:theme`) did not change, so indexed URLs and saved favorites still work.
- **Search Console:** change of address from `usetoolnest.pages.dev` submitted on 2026-12-12. Bing is set up for the new domain.
