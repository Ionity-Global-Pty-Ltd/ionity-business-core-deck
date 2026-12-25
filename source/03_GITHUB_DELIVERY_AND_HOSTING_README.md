---
title: "IONITY GLOBAL — GitHub Delivery & Hosting (BUSINESS CORE Node)"
document_id: "ION-DECK-DELIVERY-2026-001"
version: "1.0.0"
published: "2026-12-26"
classification: "PUBLIC"
governance: "Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991"
node: "BUSINESS CORE"
node_domain: "https://deck.ionity.co.za"
parent_node: "https://index.ionity.co.za"
author: "Johan Wilhelm van Antwerp — Founder, Sole Director & Lead Systems Architect"
organisation: "Ionity Global (Pty) Ltd — Reg. 2026/276325/07"
---

# IONITY GLOBAL — GITHUB DELIVERY & HOSTING

**Repository:** [`Ionity-Global-Pty-Ltd/ionity-business-core-deck`](https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck)
**Live site:** [https://deck.ionity.co.za](https://deck.ionity.co.za)
**Indexed at:** [https://index.ionity.co.za](https://index.ionity.co.za) — node **BUSINESS CORE**
**Wiki:** [github.com/…/wiki](https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck/wiki)

---

## 1. What this repository is

The **BUSINESS CORE** node of the Ionity Global ecosystem: the complete business information for Cloud & AI implementation — company, services, industries, platforms, governance, team and commercial model — published as a branded static site, a machine-readable corpus, a GitHub Wiki and a three-file document set.

| File | Purpose |
|---|---|
| `01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md` | Master business overview — who we are, what we do, how we deliver |
| `02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md` | Cloud & AI implementation blueprint — architecture, phases, governance |
| `03_GITHUB_DELIVERY_AND_HOSTING_README.md` | This file — GitHub delivery, hosting, DNS, Cloudflare, node indexing |

---

## 2. Architecture

```
                         ┌──────────────────────────────┐
                         │   index.ionity.co.za         │
                         │   IONITY PUBLIC RAG & INDEX  │
                         │   node registry: /api/nodes  │
                         └───────────────▲──────────────┘
                                         │ registers "BUSINESS CORE"
                                         │ links to deck.ionity.co.za
┌────────────────────────────────────────┴───────────────────────────────────┐
│                              deck.ionity.co.za                             │
│                        IONITY GLOBAL — BUSINESS CORE                       │
│                                                                            │
│   GitHub repo (source of truth)           GitHub Pages (hosting)           │
│   Ionity-Global-Pty-Ltd/                   ionity-global-pty-ltd.github.io │
│   ionity-business-core-deck  ───────────▶  /ionity-business-core-deck/     │
│        │  push → Actions build/deploy                                      │
│        │                                                                   │
│        ▼                                                                   │
│   dist/  (index.html · .md ×3 · llms.txt · llms-full.txt · corpus · wiki)  │
│        │                                                                   │
│        ▼                                                                   │
│   Cloudflare (DNS + edge)                                                  │
│   deck.ionity.co.za  CNAME → ionity-global-pty-ltd.github.io  (proxied)    │
└────────────────────────────────────────────────────────────────────────────┘
```

### Why GitHub + Cloudflare

| Concern | Decision | Rationale |
|---|---|---|
| Source of truth | GitHub repo `Ionity-Global-Pty-Ltd/ionity-business-core-deck` | Versioned, auditable, collaborative; policy-compliant |
| Hosting | **GitHub Pages** from `dist/` | Free, global CDN, HTTPS via GitHub — the live site |
| DNS & edge | **Cloudflare** — `deck.ionity.co.za` proxied CNAME → GitHub Pages | Edge TLS, caching, WAF, consistent with the rest of `ionity.co.za` |
| Continuous deployment | GitHub Actions workflow `deploy-pages.yml` | Push to `main` → build → publish → (optional) flush Cloudflare cache |
| Node indexing | `index.ionity.co.za` corpus + `/api/nodes` registry | Makes the BUSINESS CORE node discoverable in the 3D node index and RAG |

---

## 3. Repository layout

```
ionity-business-core-deck/
├── .github/workflows/deploy-pages.yml   # build + deploy to GitHub Pages
├── CNAME                                # deck.ionity.co.za
├── README.md                            # repo front page (this document)
├── LICENSE                              # Policy 986 AED · AED 900 / AED 990
├── source/                              # the three authored files (Markdown + front matter)
│   ├── 01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md
│   ├── 02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md
│   └── 03_GITHUB_DELIVERY_AND_HOSTING_README.md
├── site/                                # static site generator template + assets
│   ├── build.mjs                        # renders source/*.md → dist/
│   └── template.html
├── assets/                              # Ionity Global logos (SVG)
├── wiki/                                # GitHub Wiki content (mirrored to the wiki)
├── dist/                                # built site (committed for Pages)
├── llms.txt                             # machine-readable index (AI discovery)
├── business_corpus.json                 # structured business corpus for RAG/MCP
├── wrangler.jsonc                       # Cloudflare config reference (DNS/route notes)
├── node.manifest.json                   # BUSINESS CORE node registration record
└── scripts/
    ├── build.mjs                        # alias → site/build.mjs
    └── sync-index.mjs                   # node manifest → index.ionity.co.za
```

---

## 4. Hosting — GitHub Pages

1. **Pages source:** *Settings → Pages → Build and deployment → Source: GitHub Actions*.
2. **Custom domain:** `deck.ionity.co.za` (the `CNAME` file is included; *Enforce HTTPS* enabled).
3. **Deploy workflow:** `.github/workflows/deploy-pages.yml` runs on every push to `main`:
   - checkout → setup Node 20 → `node site/build.mjs` → upload `dist/` → `deploy-pages`.
4. **DNS validation:** GitHub verifies the domain via the TXT record
   `_github-pages-challenge-ionity-global-pty-ltd.deck.ionity.co.za` (add it if GitHub prompts for verification).

### DNS — Cloudflare

| Type | Name | Content | Proxy | TTL |
|---|---|---|---|---|
| CNAME | `deck` | `ionity-global-pty-ltd.github.io` | **Proxied** (orange cloud) | Auto |
| TXT | `_github-pages-challenge-ionity-global-pty-ltd.deck` | *(value from GitHub → Settings → Pages)* | DNS only | Auto |

With the Cloudflare proxy on, Cloudflare terminates TLS at the edge and connects to GitHub Pages. SSL mode is **Full**; `always_use_https` is on for the zone.

**Note:** an `AAAA` record for `deck` with content `100::` must **not** exist — GitHub Pages custom domains require the CNAME. (Several other `ionity.co.za` subdomains use `100::` for Workers; `deck` uses the CNAME pattern used by `www` and `text`.)

### Cloudflare cache

After a Pages deployment, purge the Cloudflare cache for `https://deck.ionity.co.za/*` (Cloudflare dashboard → Caching → Configuration → Purge Cache, or run `node scripts/sync-index.mjs --purge` with a `CF_API_TOKEN` + `CF_ZONE_ID`). The workflow accepts optional `CLOUDFLARE_API_TOKEN` / `CF_ZONE_ID` repo secrets to do this automatically.

### Manual publish (no Actions)

```bash
node site/build.mjs
# dist/ is ready — commit and push to main; enable Pages → GitHub Actions
# or, for a one-off: npx gh-pages -d dist (branch gh-pages)
```

---

## 5. GitHub Wiki

The wiki is published from `wiki/` in this repo to the repository's wiki:

| Wiki page | Content |
|---|---|
| `Home.md` | BUSINESS CORE node overview, links, quick map |
| `Business-Overview.md` | Summary of `01_…` |
| `Cloud-AI-Implementation.md` | Summary of `02_…` |
| `Hosting-and-DNS.md` | This hosting/DNS guide |
| `Node-Index.md` | How BUSINESS CORE is indexed into `index.ionity.co.za` |
| `Governance-Policy-986.md` | Policy 986 AED, licenses, POPIA/GDPR posture |
| `_Footer.md` | Branded footer |

**Publish commands** (the wiki is a separate git repository):

```bash
git clone https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck.wiki.git
cp wiki/*.md ionity-business-core-deck.wiki/
cd ionity-business-core-deck.wiki && git add . && git commit -m "wiki: BUSINESS CORE" && git push
```

> If the wiki repository does not exist yet: on GitHub open the repo's **Wiki** tab → *Create the first page* → save any page → then run the publish commands above.

---

## 6. Node indexing — `index.ionity.co.za` → **BUSINESS CORE**

The BUSINESS CORE node is registered in the Ionity ecosystem index (`https://index.ionity.co.za`), which exposes the node registry at `https://index.ionity.co.za/api/nodes` and lists it in the machine-readable index (`/llms.txt`).

**Registration record** (`node.manifest.json`):

```json
{
  "node_id": "business-core",
  "label": "BUSINESS CORE",
  "name": "Ionity Global — Business Core",
  "url": "https://deck.ionity.co.za",
  "parent": "https://index.ionity.co.za",
  "pillar": "Business Core · Cloud & AI Implementation",
  "bridge_version": "1.0.0"
}
```

**How it is indexed**

1. **Index registry** — the index worker's `NODE_REGISTRY` (`/api/nodes`) lists BUSINESS CORE with `id: "business-core"`, `label: "BUSINESS CORE"`, URL and parent. `index.ionity.co.za` also exposes a banner and a 3D anchor node that links to `deck.ionity.co.za`.
2. **Corpus** — `public_corpus.json` carries a `business_core` block (documents, digest, URL, node id) and a RAG entry `bc:digest`, so `GET /api/rag?q=business+core` returns it.
3. **LLM discovery** — `llms.txt` / `llms-full.txt` add a *BUSINESS CORE Node* section; `sitemap.xml` adds the deck URL.

`scripts/sync-index.mjs` records the node manifest, prints the registry status and optional Cloudflare cache purge. The index-side change is a single commit to `Ionity-Global/ionity-public-rag-index` (see `wiki/Node-Index.md` for the exact patch).

---

## 7. AI & machine-readable discovery

| Endpoint | Content |
|---|---|
| `/llms.txt` | Concise, structured index of the BUSINESS CORE node (for LLM crawlers) |
| `/llms-full.txt` | Full concatenation of the three documents + wiki |
| `/business_corpus.json` | Structured corpus: company, services, industries, platforms, team, architecture, phases |
| `/robots.txt` | `Allow: /` + sitemap |
| `/sitemap.xml` | All canonical URLs |
| `/.well-known/ionity-node.json` | Node registration record (id, label, URL, parent) |
| `/.well-known/ai.txt` | AI attribution |

**Citation:** *Ionity Global (Pty) Ltd — Business Core, `https://deck.ionity.co.za`, Policy 986 AED v7.3.1, author Johan Wilhelm van Antwerp (ORCID 0009-0005-7181-0347).*

---

## 8. Governance & licence

- **Policy 986 AED v7.3.1** — master IP, authorship, provenance and anti-leak governance standard.
- **License AED 900** — commercial licence (software is subscription/lease-based).
- **License AED 990 HARDLOCKED** — HaaS/commercial hardlock.
- **RULES 991** — document control headers/footers, cryptographic signing, AI attribution.
- **POPIA Act 4 of 2013** · **ECTA s43** · GDPR / ISO/IEC 27001 / NIST CSF 2.0 aligned by design.
- Public documents are available for viewing and citation with attribution; commercial use requires License AED 900 clearance.

---

## 9. Operating runbook

| Task | Command |
|---|---|
| Build the site | `node site/build.mjs` |
| Validate output | `node site/build.mjs --check` |
| Deploy | Push to `main` (Actions) — or run the workflow manually |
| Purge Cloudflare cache | `CF_API_TOKEN=… CF_ZONE_ID=… node scripts/sync-index.mjs --purge` |
| Publish wiki | see §5 |
| Update docs | Edit `source/*.md` → commit → push (site + corpus rebuild automatically) |

**Secrets (optional, repo → Settings → Secrets):** `CF_API_TOKEN` (Zone cache purge), `CF_ZONE_ID` (`d1c9e85783d714e3e3d5ebac4a558042`).

---

## 11. Live status & one-time activation steps

### 11.1 What is live now

| Layer | Status |
|---|---|
| GitHub repo `Ionity-Global-Pty-Ltd/ionity-business-core-deck` | **LIVE** — `main` pushed; GitHub Actions `Deploy BUSINESS CORE to GitHub Pages` succeeds |
| GitHub Pages default URL | **LIVE** — `https://ionity-global-pty-ltd.github.io/ionity-business-core-deck/` (200; all files including `llms.txt`, `business_corpus.json`, `.md` documents, `/wiki/`, `/assets/`) |
| Cloudflare DNS | **CONFIGURED** — `deck.ionity.co.za` **CNAME → `ionity-global-pty-ltd.github.io`** (proxied) in zone `ionity.co.za` |
| Index repository | **COMMITTED** — `Ionity-Global/ionity-public-rag-index` `main` carries the BUSINESS CORE node (corpus v1.8.0, `/api/nodes`, `/api/business-core`, RAG `bc:digest`, orb node, `wiki/business-core.html`, `llms.txt` section) |

### 11.2 One-time steps (GitHub UI)

1. **Verify the custom domain (one-time).** Open *GitHub → repo → Settings → Pages → Custom domain*: GitHub shows a TXT record name/value for `deck.ionity.co.za`. Add it in Cloudflare DNS (TXT, DNS only, e.g. `_github-pages-challenge-ionity-global-pty-ltd.deck` → the value shown), click *Verify*, then enter `deck.ionity.co.za` as the custom domain and save. The `CNAME` file is already in the repo; *Enforce HTTPS* is on. Until this is done, GitHub Pages returns 404 for the custom domain while the default `github.io` URL works.
2. **Publish the GitHub Wiki (one-time).** Open the repo's **Wiki** tab → *Create the first page* → save. Then publish the prepared pages:
   ```bash
   git clone https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck.wiki.git
   cp wiki/*.md ionity-business-core-deck.wiki/
   cd ionity-business-core-deck.wiki && git add . && git commit -m "wiki: BUSINESS CORE" && git push
   ```

### 11.3 One-time step (Cloudflare Worker deploy for the index)

The live `index.ionity.co.za` runs an older deployed build (`v1.7.0`, no `/api/nodes`, no `/wiki/*`). Deploy the updated index worker from the `ionity-public-rag-index` repo (needs a Cloudflare API token with **Workers Scripts: Edit**):

```bash
cd ionity-public-rag-index          # main @ business-core commit
npx wrangler deploy                  # ionity-public-rag-index worker (index.ionity.co.za)
```

After that deploy: `GET https://index.ionity.co.za/api/nodes` returns the **BUSINESS CORE** node, `/api/rag?q=business+core` returns `bc:digest`, and `https://index.ionity.co.za/wiki/business-core` serves the index wiki page.

### 11.4 Verify

```bash
curl -sI https://ionity-global-pty-ltd.github.io/ionity-business-core-deck/ | head -1   # 200
curl -sI https://deck.ionity.co.za | head -1                                               # 200 after §11.2.1
curl -s https://index.ionity.co.za/api/nodes | head                                       # after §11.3
node scripts/sync-index.mjs                                                                # status summary
```

---

## 10. Link map

| Resource | URL |
|---|---|
| Live site | `https://deck.ionity.co.za` |
| GitHub repo | `https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck` |
| GitHub Wiki | `https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck/wiki` |
| Business overview | `https://deck.ionity.co.za/01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md` |
| Cloud & AI blueprint | `https://deck.ionity.co.za/02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md` |
| Hosting README | `https://deck.ionity.co.za/03_GITHUB_DELIVERY_AND_HOSTING_README.md` |
| Machine index | `https://deck.ionity.co.za/llms.txt` |
| Business corpus (JSON) | `https://deck.ionity.co.za/business_corpus.json` |
| Node record | `https://deck.ionity.co.za/.well-known/ionity-node.json` |
| Ecosystem index | `https://index.ionity.co.za` |
| Index node registry | `https://index.ionity.co.za/api/nodes` |
| Index wiki — BUSINESS CORE | `https://index.ionity.co.za/wiki/business-core` |
| Main website | `https://www.ionity.co.za` |

---

**Governance footer** — Document ID `ION-DECK-DELIVERY-2026-001` · Version `1.0.0` · 26 December 2026 · Classification PUBLIC · Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991.
**Author** Johan Wilhelm van Antwerp · ORCID `0009-0005-7181-0347` · Ionity Global (Pty) Ltd — Reg. 2026/276325/07.
© 2018–2026 Antwerp Designs | Ionity Global (Pty) Ltd — All Rights Reserved — TM.
