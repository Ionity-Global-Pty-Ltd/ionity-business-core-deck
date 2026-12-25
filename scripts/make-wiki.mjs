#!/usr/bin/env node
/**
 * Generates the GitHub Wiki pages (wiki/*.md) for the BUSINESS CORE node
 * from the authored source documents + summaries.
 *   node scripts/make-wiki.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "source");
const WIKI = path.join(ROOT, "wiki");
fs.mkdirSync(WIKI, { recursive: true });

const NODE = "https://deck.ionity.co.za";
const IDX = "https://index.ionity.co.za";
const REPO = "https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck";
const W = `https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck/wiki`;

const read = (f) => fs.readFileSync(path.join(SRC, f), "utf8").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trim();

const buildDoc = (f) => {
  const raw = fs.readFileSync(path.join(SRC, f), "utf8");
  const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
  const meta = {};
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (fm) for (const l of fm[1].split(/\r?\n/)) { const kv = l.match(/^([A-Za-z0-9_]+):\s*(.*)$/); if (kv) meta[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1"); }
  return { meta, body };
};

const d1 = buildDoc("01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md");
const d2 = buildDoc("02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md");
const d3 = buildDoc("03_GITHUB_DELIVERY_AND_HOSTING_README.md");

// GitHub wiki renders relative links to .md pages as wiki pages when they match page names.
const wikiLink = (title, page) => `[${title}](${page})`;

const pages = {};

pages["Home.md"] = `# IONITY GLOBAL — BUSINESS CORE

**Node:** \`BUSINESS CORE\` · \`${NODE}\` · indexed in [index.ionity.co.za](${IDX})
**Repository:** [ionity-business-core-deck](${REPO}) · **License:** Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991

> The business core of **Ionity Global (Pty) Ltd** for Cloud & AI implementation: who we are, what we do, how we deliver, and how this node is hosted and indexed.

## The three files

| # | Document | ID |
|---|---|---|
| 01 | [Business Overview 2026](${NODE}/01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md) | ION-BIZ-CORE-2026-001 |
| 02 | [Cloud & AI Implementation Blueprint 2026](${NODE}/02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md) | ION-CAI-BLUEPRINT-2026-001 |
| 03 | [GitHub Delivery & Hosting README](${NODE}/03_GITHUB_DELIVERY_AND_HOSTING_README.md) | ION-DECK-DELIVERY-2026-001 |

## Wiki pages

- [Business-Overview](${W}/Business-Overview) — company, services, industries, platforms, team
- [Cloud-AI-Implementation](${W}/Cloud-AI-Implementation) — architecture, phases, governance
- [Hosting-and-DNS](${W}/Hosting-and-DNS) — GitHub Pages + Cloudflare for \`deck.ionity.co.za\`
- [Node-Index](${W}/Node-Index) — how BUSINESS CORE is indexed into \`index.ionity.co.za\`
- [Governance-Policy-986](${W}/Governance-Policy-986) — Policy 986 AED, licenses, POPIA/GDPR

## Quick facts

| Item | Value |
|---|---|
| Organisation | Ionity Global (Pty) Ltd — Reg. 2026/276325/07 |
| Lineage | Antwerp Designs (Est. 2018 · 2018/649581/07) → AEDI (2024) → Ionity Global (Pty) Ltd (2026) |
| Founder | Johan Wilhelm van Antwerp — Founder, Sole Director & Lead Systems Architect — [ORCID 0009-0005-7181-0347](https://orcid.org/0009-0005-7181-0347) |
| HQ | Centurion, Gauteng, South Africa · SAST / UTC+2 |
| Contact | ai@ionity.today · +27 64 699 9877 |
| Web | [www.ionity.co.za](https://www.ionity.co.za) · [deck.ionity.co.za](${NODE}) · [index.ionity.co.za](${IDX}) |
| Mission | Dependable, Cloud & edge-first AI solutions for industrial, agricultural and domestic environments |
| Vision | The leading provider of IoT and Edge AI solutions across Southern Africa |

## Machine-readable

- \`${NODE}/llms.txt\` · \`${NODE}/llms-full.txt\` · \`${NODE}/business_corpus.json\`
- \`${NODE}/.well-known/ionity-node.json\` · \`${NODE}/sitemap.xml\`
- \`${IDX}/api/nodes\` (node registry) · \`${IDX}/api/rag?q=business+core\` · \`${IDX}/wiki/business-core\`

---
© 2018–2026 Antwerp Designs | Ionity Global (Pty) Ltd — All Rights Reserved — TM · Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991.
`;

pages["Business-Overview.md"] = `# Business Overview 2026

> Canonical document: [\`01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md\`](${NODE}/01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md) · \`ION-BIZ-CORE-2026-001\` · v${d1.meta.version} · ${d1.meta.published}

${d1.body.replace(/\(https:\/\/deck\.ionity\.co\.za\/([^)]+)\)/g, `(${NODE}/$1)`)}
`;

pages["Cloud-AI-Implementation.md"] = `# Cloud & AI Implementation Blueprint 2026

> Canonical document: [\`02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md\`](${NODE}/02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md) · \`ION-CAI-BLUEPRINT-2026-001\` · v${d2.meta.version} · ${d2.meta.published}

${d2.body}
`;

pages["Hosting-and-DNS.md"] = `# Hosting & DNS — deck.ionity.co.za

> Canonical document: [\`03_GITHUB_DELIVERY_AND_HOSTING_README.md\`](${NODE}/03_GITHUB_DELIVERY_AND_HOSTING_README.md) · \`ION-DECK-DELIVERY-2026-001\`

## Stack

| Layer | Value |
|---|---|
| Source of truth | GitHub repository [\`Ionity-Global-Pty-Ltd/ionity-business-core-deck\`](${REPO}) |
| Hosting | GitHub Pages — \`ionity-global-pty-ltd.github.io/ionity-business-core-deck/\` (site is in \`dist/\`) |
| Custom domain | \`deck.ionity.co.za\` (\`CNAME\` file in the repo + GitHub Pages custom domain) |
| DNS + edge | Cloudflare zone \`ionity.co.za\` (\`d1c9e85783d714e3e3d5ebac4a558042\`) |
| Deployment | GitHub Actions \`.github/workflows/deploy-pages.yml\` on push to \`main\` |
| TLS | GitHub Pages certificate (Full SSL on Cloudflare; \`always_use_https\` on) |

## DNS records (Cloudflare)

| Type | Name | Content | Proxy | TTL |
|---|---|---|---|---|
| CNAME | \`deck\` | \`ionity-global-pty-ltd.github.io\` | Proxied | Auto |
| TXT | \`_github-pages-challenge-ionity-global-pty-ltd.deck\` | value from GitHub Pages settings | DNS only | Auto |

> Do **not** add an \`AAAA 100::\` record for \`deck\` — GitHub Pages needs the CNAME pattern (same as \`www\`).

## Runbook

\`\`\`bash
node site/build.mjs                       # rebuild dist/
node site/build.mjs --check               # build + validate
git add -A && git commit -m "docs: update" && git push   # Actions deploys
\`\`\`

## Live status & one-time activation

- **Live now:** GitHub Pages default URL — https://ionity-global-pty-ltd.github.io/ionity-business-core-deck/ (Actions workflow \`deploy-pages.yml\` succeeds on every push to \`main\`).
- **DNS configured:** \`deck.ionity.co.za\` CNAME → \`ionity-global-pty-ltd.github.io\` (proxied, Cloudflare zone \`ionity.co.za\`).
- **One-time — verify the custom domain:** GitHub → repo → *Settings → Pages → Custom domain*: GitHub shows a TXT record for \`deck.ionity.co.za\`; add the TXT in Cloudflare, click *Verify*, then save \`deck.ionity.co.za\` as the custom domain. Until then GitHub Pages returns 404 for \`deck.ionity.co.za\` (the default github.io URL works).
- **One-time — publish the GitHub Wiki:** open the repo's *Wiki* tab → *Create the first page* → save, then push the prepared pages:
  \`\`\`bash
  git clone https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck.wiki.git
  cp wiki/*.md ionity-business-core-deck.wiki/ && cd ionity-business-core-deck.wiki && git add . && git commit -m "wiki: BUSINESS CORE" && git push
  \`\`\`
- **One-time — deploy the index worker:** the live \`index.ionity.co.za\` runs an older deployed build; run \`npx wrangler deploy\` in the \`ionity-public-rag-index\` repo (main already carries BUSINESS CORE) with a Workers Scripts: Edit token. Then \`/api/nodes\`, \`/api/rag?q=business+core\` (bc:digest) and \`/wiki/business-core\` go live.

**Cloudflare cache:** purge \`https://deck.ionity.co.za/*\` after a deploy (dashboard → Caching → Purge, or \`node scripts/sync-index.mjs --purge\` with \`CF_API_TOKEN\` + \`CF_ZONE_ID\`).

## Wiki publishing

\`\`\`bash
git clone https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck.wiki.git
cp wiki/*.md ionity-business-core-deck.wiki/
cd ionity-business-core-deck.wiki && git add . && git commit -m "wiki: BUSINESS CORE" && git push
\`\`\`

---

${d3.body.split("\n---\n")[0]}
`;

pages["Node-Index.md"] = `# Node Index — BUSINESS CORE → index.ionity.co.za

The **BUSINESS CORE** node is registered in the Ionity Ecosystem Index at [${IDX}](${IDX}).

## Registration record

\`\`\`json
${JSON.stringify({
  node_id: "business-core",
  label: "BUSINESS CORE",
  name: "Ionity Global — Business Core",
  url: NODE,
  parent: IDX,
  parent_registry: `${IDX}/api/nodes`,
  pillar: "Business Core · Cloud & AI Implementation",
  governance: "Policy 986 AED v7.3.1",
  repo: REPO,
  wiki: `${REPO}/wiki`,
}, null, 2)}
\`\`\`

## Index endpoints

| Endpoint | Purpose |
|---|---|
| \`${IDX}/api/nodes\` | Node registry (includes \`business-core\`, label \`BUSINESS CORE\`) |
| \`${IDX}/api/rag?q=business+core\` | RAG search — returns the \`bc:digest\` entry and business-core segments |
| \`${IDX}/api/catalog\` | Full catalog — includes \`business_core\` block and the orb node |
| \`${IDX}/llms.txt\` | Machine-readable index — BUSINESS CORE section |
| \`${IDX}/wiki/business-core\` | This node's page on the index wiki |
| \`${IDX}/\` | 3D node index — anchor link + pill for BUSINESS CORE → \`${NODE}\` |

## How the index was updated

1. \`src/public_corpus.json\` — added the \`business_core\` block (documents, digest, URL, node id), a \`rag_entries\` entry \`bc:digest\`, an orb node \`business-core\` and the \`index-node\` in \`uniform_relations\`.
2. \`src/ui_bundle.js\` — \`llms.txt\` / \`llms-full.txt\` / sitemap add the BUSINESS CORE section; the index page adds a banner and an anchor link to \`${NODE}\`.
3. \`src/worker.js\` — adds \`GET /api/nodes\`; deploy the worker via \`wrangler deploy\` to make the registry live.

## Verify

\`\`\`bash
curl -s ${IDX}/api/nodes | head
curl -s "${IDX}/api/rag?q=business+core" | head
curl -sI ${NODE} | head -1
\`\`\`

---
Ionity Global (Pty) Ltd — Reg. 2026/276325/07 · Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991.
`;

pages["Governance-Policy-986.md"] = `# Governance — Policy 986 AED

**Policy 986 AED v7.3.1** (Master \`AEDPOL986M0149\`) is the constitutional IP, authorship, provenance and anti-leak governance standard authored by Johan Wilhelm van Antwerp. It governs every Ionity deliverable and client handover, mandates attribution, prohibits watermark/comment stripping, and enforces remedies against unauthorised data leaks or commercial IP misappropriation.

| Instrument | Scope |
|---|---|
| Policy 986 AED v7.3.1 | Primary constitutional IP standard; overrides subordinate terms in intent |
| License AED 900 | Commercial licence — software is subscription/lease-based; commercial use requires clearance |
| License AED 990 HARDLOCKED | HaaS/commercial hardlock: hardware remains owned & maintained by Ionity Global; integration paths remain trade secrets; student training is zero-cost |
| ION-EULA-HAAS-001 | Hardware, Software & HaaS EULA — cryptographic OTA verification, offline SD/RTC buffering, termination on reverse engineering |
| MIT / Apache-2.0 / GPL-3.0 | Open-source licences where stated on public utilities, SDKs and repos |
| CC BY-NC-SA 4.0 / BY-NC-ND 4.0 | Public viewing, academic citation and non-commercial sharing with attribution |
| RULES 991 | Document control headers/footers, cryptographic signing (PGP/SSH/C2PA), AI attribution (\`/ai.txt\`) |
| POPIA Act 4 of 2013 · ECTA s43 | SA law compliance; first-party consent; GDPR / ISO 27001 / NIST CSF 2.0 aligned by design |

**Author line:** Johan Wilhelm van Antwerp · ORCID \`0009-0005-7181-0347\` · Ionity Global (Pty) Ltd — Reg. 2026/276325/07.
**Disambiguation:** Ionity refers exclusively to \`www.ionity.today\`, \`www.ionity.co.za\`, \`www.ionity.world\` and \`ionity.co.za\` subdomains; not affiliated with IONITY GmbH (\`ionity.com\`).
`;

pages["_Footer.md"] = `**IONITY GLOBAL — BUSINESS CORE** · \`deck.ionity.co.za\` · node \`BUSINESS CORE\` → [index.ionity.co.za](${IDX}) · Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991 · © 2018–2026 Antwerp Designs | Ionity Global (Pty) Ltd — Author: Johan Wilhelm van Antwerp (ORCID 0009-0005-7181-0347)`;

for (const [name, content] of Object.entries(pages)) {
  fs.writeFileSync(path.join(WIKI, name), content.trimEnd() + "\n");
  console.log("[wiki]", name, (content.length / 1024).toFixed(1) + " KB");
}
