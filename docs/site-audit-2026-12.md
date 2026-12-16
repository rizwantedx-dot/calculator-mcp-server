# Site Audit — calculatormcp.store (December 2026)

**Date:** 2026-12-17 · **Scope:** live production site + this repo (read-only, no code changed)
**Method:** Claude SEO skills (technical, schema, content, GEO) run against the live site, plus PageSpeed Insights (Lighthouse 13.8), Playwright at 375px and 1280px, curl header/UA probes, and web searches for the brand. Key findings were re-checked by hand with curl on 2026-12-17.

> **Stack note:** the brief described a Next.js 14 app (`app/`, `components/`, `blog/`). This repo is actually an **Express 5 + TypeScript** server. Routes are in `src/server.ts`, server-rendered pages in `src/pages.ts` / `src/library.ts`, discovery files in `src/discovery.ts`, and static assets in `public/`. All file references below use those real paths.

---

## 1. Scorecard

| Area | Score | One-line verdict |
|---|---|---|
| Technical SEO | **84** | Clean crawl/index setup; default Express 404 and no `/tools` index |
| Schema / structured data | **62** | Only WebPage/Breadcrumb on tool pages; no Organization/WebApplication |
| Content quality | **48** | Tool pages are ~350 words, ~40% of it shared MCP setup boilerplate |
| E-E-A-T / Trust | **35** | No About/Contact/author; YMYL tax content with no named reviewer |
| GEO / AI citability | **66** | Excellent `llms.txt` + MCP server card; no markdown, weak entity |
| AI-crawler access | **74** | robots.txt open, but the edge returns **403 to bingbot** and 429 to GPTBot |
| UX / Conversion | **72** | Primary goal ("connect your AI") is buried among equal-weight choices |
| Accessibility | **90** | Lighthouse 100; small touch targets, empty heading, banner focus order |
| Performance | **97** | LCP 0.9s mobile, TBT 0; `max-age=0` caching on all assets |
| AdSense readiness | **20** | Missing trust pages, thin content, no certified CMP, no ads.txt |
| **Overall (weighted)** | **≈63** | Strong engineering foundation, weak publisher/trust layer |

---

## 2. Findings ranked by impact

### Critical / High

| # | Area | Finding | Evidence | Fix (file) |
|---|---|---|---|---|
| 1 | Crawl / GEO | **The edge blocks Bing's crawler.** A bingbot UA gets 403. GPTBot gets 429. Playwright first hit a "Checking your browser…" 403 interstitial. Bing's index feeds Copilot and parts of ChatGPT search. | curl with bingbot UA → 403 (re-verified). The app has no UA blocking (`src/server.ts`), so the block is the Hostinger/CDN bot protection. | Hosting panel: allowlist verified bots (Bingbot, Googlebot, OAI-SearchBot, GPTBot, ClaudeBot, PerplexityBot). Confirm with Bing Webmaster Tools URL Inspection, since a spoofed UA may be treated differently from real Bingbot. |
| 2 | E-E-A-T / AdSense | **No About, Contact, Editorial policy or Methodology page, and no named owner or author** on tax and paycheck (YMYL) pages. | `/about` and `/contact` → 404. The footer has only Methods, Privacy, Terms. | Add routes in `src/pages.ts` (next to the privacy/terms renderers). Add a byline and "Reviewed by" to the article and tool templates in `src/pages.ts` and `src/library.ts`. |
| 3 | Content / AdSense | **Thin, templated tool pages.** About 317–372 words each, ~150 of them the identical 7-client setup block. Several tools link out to sister domains for the actual calculator, which reads as a doorway pattern. | `/tools/debt-yield` → "Open full calculator ↗" goes to debtyieldcalculation.com. | `src/pages.ts`, `src/catalog.ts`: add an inline calculator form (reuse `public/studio.js`/`flow.js`), 600+ unique words (formula, assumptions, rate tables, FAQs, edge cases), and move the setup block behind `<details>` or onto one shared page. |
| 4 | Schema | **No per-calculator `WebApplication`, and no site-wide `Organization` node.** Tool pages emit only WebSite, WebPage and BreadcrumbList. | Live JSON-LD on `/tools/*`. | `src/pages.ts:63-97`: add an `Organization` node (`@id: #org`, logo, sameAs) and, for tool pages, a `WebApplication` (`applicationCategory`, `operatingSystem: "Web"`, `offers` price 0, `publisher` → `#org`). |
| 5 | Content / Trust | **Sources cite sister domains, not primary authorities.** Tax pages don't state the tax year or rate effective date next to the figures. | "Sources" sections on tool pages. | `src/catalog.ts` / `src/sources.ts`: per-tool primary URLs (IRS, state revenue departments, Census), tax year, and effective dates. |
| 6 | UX / Conversion | **The primary CTA is diluted.** At 375px the H1 starts at 302px and "Connect your AI" at 484px. It shares equal weight with "Explore tools", 8 client tabs and 5 copy buttons. | Playwright 375px snapshot. | `public/index.html:25-46`: make one primary button, put the endpoint URL with a single copy button in the hero, and turn "Explore tools" into a text link. |
| 7 | Performance | **No caching on static assets.** Every CSS, JS and image file has `Cache-Control: public, max-age=0`. | `curl -I /style.css` (re-verified). | `src/server.ts:87`: `express.static(dir, { maxAge: "7d" })`, plus `immutable` with version query strings on `style.css` and `app.js`. |
| 8 | Technical | **The 404 page is Express's default** (`Cannot GET /x`) with no navigation. `/tools` and `/tools/` also 404. | `/nope-xyz`, `/tools` → 404 (re-verified). | Styled catch-all 404 before the error handler at `src/server.ts:241`. Add a `/tools` index page in `src/pages.ts` (near the sitemap at ~335). |

### Medium

| # | Area | Finding | Fix (file) |
|---|---|---|---|
| 9 | AdSense / Privacy | **Not consent-ready for ads.** There is a custom GA consent banner (`public/metrics.js:39-78`), but no Google-certified CMP (needed for EEA/UK ad serving). `/ads.txt` → 404. The privacy policy is ~156 words, with no controller identity, contact, ad cookies or GDPR/CCPA rights. | Adopt Google's free Privacy & messaging CMP when applying. Add `public/ads.txt` after approval. Expand the privacy and terms copy in `src/pages.ts`. Add a `/cookies` page. |
| 10 | GEO | **No markdown delivery.** `Accept: text/markdown` returns HTML, and `/tools/*.md` → 404. `/llms-full.txt` → 404. | `src/discovery.ts` / `src/pages.ts`: `.md` twins for tools and guides, `<link rel="alternate" type="text/markdown">`, and `/llms-full.txt` (concatenated methods and formulas). |
| 11 | GEO / Entity | **No off-site footprint.** Brand searches return only unrelated "calculator MCP" servers. The name is generic, the GitHub handle differs from the brand, and `sameAs` has a single entry. | Off-site: list on the official MCP Registry, Glama, Smithery, mcp.so and PulseMCP using "Calculator MCP (calculatormcp.store)". On-site: more `sameAs`, and an About line plus "Last updated" in `llms.txt` (`src/discovery.ts:~167`). |
| 12 | Technical | **Titles too long on guides:** 87, 77 and 71 characters (`/guides/how-to-add-mcp-server-to-claude/`, `/guides/chatgpt-mcp-server/`, `/guides/cursor-mcp-servers/`). The research page description is 176 characters, while `/terms` (47) and `/changelog/` (62) are too short. | Drop the "— connect and test Calculator MCP" suffix in the `src/library.ts` and `src/pages.ts` title templates. |
| 13 | Content | **The meta description is repeated verbatim as the first body paragraph** under the H1. | `src/pages.ts:266`: use a separate intro line. |
| 14 | Performance | **Desktop CLS 0.094**, just under the 0.1 limit, all from `div.intro`. The "Server online / v0.7.1" row is filled in after first paint. | `public/index.html:25-31`: reserve the row height or render the version on the server. |
| 15 | A11y | Empty `<h2 id="prompt-title">` until JS runs. The consent banner sits at tab stops 5–6, ahead of the CTA. 12 touch targets are under 24px at 375px (WCAG 2.5.8): the version link, "Setup help ↗" and footer links. | `public/index.html:243` (default text). `public/metrics.js:39-78` (aria-label, defer the banner until interaction). `public/style.css` (`padding-block` on inline links). |
| 16 | Technical | An intermittent **307 self-redirect** on `/tools/maryland-paycheck` (1 in 4 requests). It comes from the edge, not the app. | Check Hostinger edge rules and logs. It is probably the same bot protection as finding 1. |

### Low

- `/favicon.ico` → 404. `<link rel="icon" href="/icon.svg">` exists, but browsers and crawlers still request `.ico`. Fix: add `public/favicon.ico`.
- `share.png` is 393 KB. Compress it to about 60 KB for reliable link previews.
- The sitemap has no `<lastmod>`. Fix at `src/pages.ts:335-343` using real per-page dates from `src/data/freshness.json`, not "now".
- `og:type` is hard-coded to `website` in `meta()` at `src/pages.ts:102`. Use `article` for `/blog/*`.
- Helmet defaults `referrer-policy: no-referrer` and `CORP: same-origin` at `src/server.ts:32`. Consider `strict-origin-when-cross-origin`, and `cross-origin` for `share.png`.
- Render-blocking `style.css` costs 130–150 ms on mobile. Inline about 3 KB of hero CSS and minify the rest.
- When clipboard copy fails, the text isn't auto-selected. Fix at `public/app.js:441-443` (and the similar handlers) with `getSelection().selectAllChildren(...)`.
- Homepage FAQ content has no `FAQPage` markup. Rich results are now limited, so the benefit is mainly AI citation.
- No A2A agent card or `/.well-known/api-catalog`. These are cheap additions to `src/discovery.ts`.

### What already works (keep it)

- Pages are server-rendered. Content, meta and JSON-LD are in the raw HTML.
- The sitemap has 30 URLs, all 200, all matching their canonicals. robots.txt is clean.
- HTTPS and the www→apex redirects are correct. HSTS, CSP and the other helmet headers are in place.
- Lighthouse scores 100/100 for performance and accessibility on mobile. LCP is about 0.9s, TBT 0.
- There is a skip link, visible focus styles, labelled form fields, proper landmarks, and `prefers-reduced-motion` support.
- `llms.txt`, `/.well-known/mcp/server-card.json`, `/openapi.json` and `/server.json` are all present and well formed.
- Visible "Reviewed" dates, method versions, worked examples and a changelog are real freshness signals.
- Titles match search intent (for example "Maryland Paycheck Calculator by County 2026").

---

## 3. Prioritized action plan

### Phase 1: this week (low effort, high impact)

1. **Hosting/WAF:** allowlist verified search and AI bots. Re-test bingbot, GPTBot and Googlebot, then confirm in Bing Webmaster Tools and GSC URL Inspection. *(off-repo; findings 1, 16)*
2. `src/server.ts:87`: add `maxAge` to static assets. *(finding 7)*
3. `src/server.ts:~241` + `src/pages.ts`: add a styled 404 and a `/tools` index. *(finding 8)*
4. `src/pages.ts:63-97`: add the `Organization` and per-tool `WebApplication` JSON-LD. *(finding 4)*
5. `public/favicon.ico`, `public/index.html:243` (heading text), touch-target padding in `public/style.css`. *(finding 15, low)*

### Phase 2: next 2–4 weeks (trust and content)

6. Create the `/about`, `/contact`, `/editorial-policy` and `/methodology` pages, add a named author/reviewer byline, and expand the privacy policy. *(findings 2, 9)*
7. Rewrite the 5 strongest tool pages first (paycheck and sales-tax): inline calculator, 600+ unique words, primary-source citations with tax year and effective dates. Collapse the setup block. *(findings 3, 5, 13)*
8. Hero redesign around one "Connect your AI" CTA, with the endpoint and copy button in the hero. Fix the CLS row. *(findings 6, 14)*
9. Shorten the guide titles and fix the description lengths. *(finding 12)*

### Phase 3: 1–2 months (authority and AdSense)

10. Markdown twins, `/llms-full.txt`, and "Last updated" plus operator lines in `llms.txt`. *(finding 10)*
11. Registry listings and brand disambiguation off-site, and expand `sameAs`. *(finding 11)*
12. Decide on the sister-domain strategy. Either serve calculators on this domain or accept that this site is a developer hub, not an ad property. *(finding 3)*
13. **Apply to AdSense only after steps 6–7 and 12.** At that point: add a certified CMP, `ads.txt`, a `/cookies` page, and keep ad units off developer and agent pages (`/mcp`, `/agents*`, setup guides). *(finding 9)*

---

## 4. Limits of this audit

- **No real-user Core Web Vitals data.** CrUX has no data for this origin, so INP is unmeasured. The performance numbers are Lighthouse lab numbers.
- **Bot blocking was tested with spoofed user-agents** from a non-Bing IP. Real Bingbot may be treated differently, so verify in Bing Webmaster Tools.
- **Not run or not fully covered:**
  - The schema markup was not run through Google's Rich Results Test.
  - Internal links were not crawled per page, so orphan pages are not mapped.
  - Only 2 brand-visibility searches were run.
  - Content sampling covered 8 pages.
- **GSC/GA4/Bing account data was not pulled.** Traffic-weighted prioritization would need it.
