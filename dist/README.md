# IONITY GLOBAL — BUSINESS CORE

**Node `BUSINESS CORE`** · Live at **[deck.ionity.co.za](https://deck.ionity.co.za)** · Indexed in **[index.ionity.co.za](https://index.ionity.co.za)**
**Governance:** Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991 · **Author:** Johan Wilhelm van Antwerp ([ORCID 0009-0005-7181-0347](https://orcid.org/0009-0005-7181-0347))

> The complete business information of **Ionity Global (Pty) Ltd** for **Cloud & AI implementation** — published as a branded site, a machine-readable corpus, a GitHub Wiki and three core documents.

---

## The three files

| # | File | Document ID |
|---|---|---|
| 01 | [Business Overview 2026](./source/01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md) | `ION-BIZ-CORE-2026-001` |
| 02 | [Cloud & AI Implementation Blueprint 2026](./source/02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md) | `ION-CAI-BLUEPRINT-2026-001` |
| 03 | [GitHub Delivery & Hosting README](./source/03_GITHUB_DELIVERY_AND_HOSTING_README.md) | `ION-DECK-DELIVERY-2026-001` |

Live URLs:
- https://deck.ionity.co.za/01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md
- https://deck.ionity.co.za/02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md
- https://deck.ionity.co.za/03_GITHUB_DELIVERY_AND_HOSTING_README.md

---

## Hosting & delivery

| Layer | Service | Detail |
|---|---|---|
| Source of truth | GitHub | `Ionity-Global-Pty-Ltd/ionity-business-core-deck` |
| Hosting | **GitHub Pages** | `dist/` → `ionity-global-pty-ltd.github.io/ionity-business-core-deck/` |
| Domain | **Cloudflare DNS** | `deck.ionity.co.za` CNAME → `ionity-global-pty-ltd.github.io` (proxied) |
| Deploy | GitHub Actions | `.github/workflows/deploy-pages.yml` on push to `main` |
| Wiki | GitHub Wiki | `wiki/*.md` → [`…/wiki`](https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck/wiki) |
| Node index | `index.ionity.co.za` | node **BUSINESS CORE** → `https://index.ionity.co.za/api/nodes` |

### Repository layout

```
source/                 the three authored documents (Markdown + front matter)
site/build.mjs          zero-dependency static site builder (source/*.md → dist/)
site/template.html      branded Ionity Global page template
scripts/make-wiki.mjs   generates wiki/*.md from source/
scripts/sync-index.mjs  node status + optional Cloudflare cache purge
wiki/                   GitHub Wiki pages (Home, Business-Overview, Cloud-AI-Implementation, Hosting-and-DNS, Node-Index, Governance-Policy-986)
dist/                   built site (committed for GitHub Pages): index.html, .md ×3, llms.txt, llms-full.txt, business_corpus.json, sitemap.xml, robots.txt, .well-known/, assets/, wiki/
assets/logos/           official Ionity Global logos + brand hero
node.manifest.json      BUSINESS CORE node registration record
wrangler.jsonc          Cloudflare / DNS reference for deck.ionity.co.za
.github/workflows/      deploy-pages.yml (build + deploy + optional cache purge)
```

### Build locally

```bash
node scripts/make-wiki.mjs   # regenerate wiki pages
node site/build.mjs --check  # rebuild dist/ and validate
```

### DNS (Cloudflare — zone `ionity.co.za`)

| Type | Name | Content | Proxy |
|---|---|---|---|
| CNAME | `deck` | `ionity-global-pty-ltd.github.io` | Proxied |
| TXT | `_github-pages-challenge-...` | *(value GitHub shows in Settings → Pages → Custom domain)* | DNS only |

### Live status & one-time activation

- **Live now:** GitHub Pages default URL — `https://ionity-global-pty-ltd.github.io/ionity-business-core-deck/` (Actions `deploy-pages.yml` succeeds on push to `main`).
- **DNS configured:** `deck.ionity.co.za` CNAME → `ionity-global-pty-ltd.github.io` (proxied).
- **One-time — verify the custom domain:** GitHub → repo → *Settings → Pages → Custom domain*: add the TXT record GitHub shows in Cloudflare, click *Verify*, save `deck.ionity.co.za`. (Until then GitHub returns 404 for the custom domain; the github.io URL works.)
- **One-time — publish the GitHub Wiki:** open the repo's *Wiki* tab → *Create the first page* → save; then push `wiki/*.md` to the `.wiki.git` remote (see `wiki/Hosting-and-DNS.md`).
- **One-time — deploy the index worker:** run `npx wrangler deploy` in `Ionity-Global/ionity-public-rag-index` (main already carries BUSINESS CORE) with a Workers Scripts: Edit token → `/api/nodes`, `/api/rag?q=business+core` (`bc:digest`) and `/wiki/business-core` go live.

---

## Node indexing — `index.ionity.co.za` → **BUSINESS CORE**

| Endpoint | What it returns |
|---|---|
| `https://index.ionity.co.za/api/nodes` | Node registry — includes `business-core` / **BUSINESS CORE** |
| `https://index.ionity.co.za/api/rag?q=business+core` | RAG results — `bc:digest` + business-core segments |
| `https://index.ionity.co.za/wiki/business-core` | BUSINESS CORE page on the index wiki |
| `https://index.ionity.co.za/llms.txt` | Machine index with the BUSINESS CORE section |

Index-side change: `Ionity-Global/ionity-public-rag-index` — `src/public_corpus.json`, `src/ui_bundle.js`, `src/worker.js` (see `wiki/Node-Index.md`).

---

## AI & discovery endpoints

| URL | Content |
|---|---|
| `/llms.txt` | Concise node index for LLM crawlers |
| `/llms-full.txt` | Full corpus (3 docs + wiki) |
| `/business_corpus.json` | Structured business corpus |
| `/.well-known/ionity-node.json` | Node registration record |
| `/.well-known/ai.txt` · `/robots.txt` · `/sitemap.xml` | Attribution, crawl, sitemap |

---

## Governance

**Policy 986 AED v7.3.1** · **License AED 900** (commercial) · **License AED 990 HARDLOCKED** (HaaS) · **RULES 991** · POPIA Act 4 of 2013 · ECTA s43 · GDPR / ISO/IEC 27001 / NIST CSF 2.0 aligned. See [`LICENSE`](./LICENSE).

© 2018–2026 Antwerp Designs | Ionity Global (Pty) Ltd — All Rights Reserved — TM.
Ionity refers exclusively to `www.ionity.today`, `www.ionity.co.za`, `www.ionity.world` and `ionity.co.za` subdomains; not affiliated with IONITY GmbH (`ionity.com`).
