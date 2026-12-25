#!/usr/bin/env node
/**
 * IONITY GLOBAL — BUSINESS CORE static site builder
 * Renders source/*.md → dist/ (index.html, .md files, llms.txt, corpus, wiki, well-known).
 * Zero dependencies. Node >= 18.
 *
 *   node site/build.mjs           # build
 *   node site/build.mjs --check   # build + validate
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "source");
const DIST = path.join(ROOT, "dist");
const NODE_DOMAIN = "https://deck.ionity.co.za";
const INDEX_DOMAIN = "https://index.ionity.co.za";
const REPO = "Ionity-Global-Pty-Ltd/ionity-business-core-deck";
const REPO_URL = `https://github.com/${REPO}`;

const DOCS = [
  { file: "01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md", id: "doc1", slot: "{{DOC1}}", docId: "ION-BIZ-CORE-2026-001", label: "Business Overview 2026" },
  { file: "02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md", id: "doc2", slot: "{{DOC2}}", docId: "ION-CAI-BLUEPRINT-2026-001", label: "Cloud & AI Implementation Blueprint 2026" },
  { file: "03_GITHUB_DELIVERY_AND_HOSTING_README.md", id: "doc3", slot: "{{DOC3}}", docId: "ION-DECK-DELIVERY-2026-001", label: "GitHub Delivery & Hosting README" },
];

/* ------------------------------------------------------------------ utils */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "section";

function parseFrontMatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: raw };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
  }
  return { meta, body: raw.slice(m[0].length) };
}

/* ------------------------------------------------------- markdown → html */
function inline(text) {
  let t = esc(text);
  // code spans first (protect their content)
  const codes = [];
  t = t.replace(/`([^`]+)`/g, (_, c) => { codes.push(`<code>${c}</code>`); return `\u0000${codes.length - 1}\u0000`; });
  // protect backslash escapes (\| \* \_ ...) so they render literally
  const escLit = [];
  t = t.replace(/\\([|*_`#\-\\])/g, (_, ch) => { escLit.push(ch); return `\u0001${escLit.length - 1}\u0001`; });
  // protect arrow tokens from emphasis parsing
  t = t.replace(/<-(?=[->])|(?<=->)->|->|=>/g, (m) => { escLit.push(m); return `\u0001${escLit.length - 1}\u0001`; });
  // links [text](url)
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|#[^)\s]+|\/[^)\s]*)\)/g, (_, txt, url) => {
    const ext = /^https?:\/\//.test(url) && !url.startsWith(NODE_DOMAIN) ? ' target="_blank" rel="noopener"' : "";
    return `<a href="${url.replace(/"/g, "%22")}"${ext}>${txt}</a>`;
  });
  // auto-link bare https URLs
  t = t.replace(/(^|[\s(])(https?:\/\/[^\s<)"]+[^\s<).,;:"])/g, (m, pre, url) => `${pre}<a href="${url}" target="_blank" rel="noopener">${url}</a>`);
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  t = t.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
  t = t.replace(/\u0001(\d+)\u0001/g, (_, i) => escLit[Number(i)]);
  return t;
}

function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  const listStack = []; // 'ul' | 'ol'

  const closeLists = (toDepth = 0) => {
    while (listStack.length > toDepth) out.push(listStack.pop() === "ol" ? "</ol>" : "</ul>");
  };
  const isTableSep = (l) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(l);
  const splitRow = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));

  while (i < lines.length) {
    const line = lines[i];

    // fenced code
    if (/^\s*```/.test(line)) {
      closeLists();
      const buf = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${esc(buf.join("\n"))}</code></pre>`);
      continue;
    }
    // blank
    if (!line.trim()) { if (listStack.length) closeLists(); i++; continue; }
    // hr
    if (/^\s*---+\s*$/.test(line)) { closeLists(); out.push("<hr />"); i++; continue; }
    // heading
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h && !listStack.length) {
      const lvl = h[1].length;
      out.push(`<h${lvl} id="${slug(h[2])}">${inline(h[2])}</h${lvl}>`);
      i++;
      continue;
    }
    // blockquote (group consecutive > lines)
    if (/^\s*>/.test(line)) {
      closeLists();
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ""));
      out.push(`<blockquote>${mdToHtml(buf.join("\n"))}</blockquote>`);
      continue;
    }
    // table
    if (line.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      closeLists();
      const head = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(splitRow(lines[i++]));
      let html = "<table><thead><tr>" + head.map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>";
      for (const r of rows) html += "<tr>" + head.map((_, ci) => `<td>${inline(r[ci] ?? "")}</td>`).join("") + "</tr>";
      html += "</tbody></table>";
      out.push(html);
      continue;
    }
    // list item
    const li = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
    if (li) {
      const indent = Math.floor(li[1].replace(/\t/g, "  ").length / 2);
      const type = /\d/.test(li[2]) ? "ol" : "ul";
      while (listStack.length > indent + 1) out.push(listStack.pop() === "ol" ? "</ol>" : "</ul>");
      if (listStack.length === indent + 1 && listStack[listStack.length - 1] !== type) { out.push(listStack.pop() === "ol" ? "</ol>" : "</ul>"); listStack.push(type); out.push(`<${type}>`); }
      while (listStack.length < indent + 1) { listStack.push(type); out.push(`<${type}>`); }
      out.push(`<li>${inline(li[3])}</li>`);
      i++;
      continue;
    }
    // paragraph (collect until blank / structural)
    closeLists();
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|\s*>|\s*---+\s*$)/.test(lines[i]) &&
      !/^(\s*)([-*+]|\d+[.)])\s+/.test(lines[i]) && !(lines[i].includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1]))) {
      buf.push(lines[i++]);
    }
    out.push(`<p>${inline(buf.join(" "))}</p>`);
  }
  while (listStack.length) out.push(listStack.pop() === "ol" ? "</ol>" : "</ul>");
  return out.join("\n");
}

/* ------------------------------------------------------------- corpus */
function buildCorpus(docs) {
  const strip = (md) => md.replace(/[`*#>|]/g, " ").replace(/\s+/g, " ").trim();
  return {
    node_id: "business-core",
    label: "BUSINESS CORE",
    name: "Ionity Global — Business Core",
    url: NODE_DOMAIN,
    parent: INDEX_DOMAIN,
    index_url: `${INDEX_DOMAIN}/api/nodes`,
    repo: REPO_URL,
    governance: "Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991",
    author: { name: "Johan Wilhelm van Antwerp", role: "Founder, Sole Director & Lead Systems Architect", orcid: "https://orcid.org/0009-0005-7181-0347" },
    organisation: { name: "Ionity Global (Pty) Ltd", reg: "2026/276325/07", predecessor: "Antwerp Designs (Est. 2018 · 2018/649581/07)", hq: "Centurion, Gauteng, South Africa", web: "https://www.ionity.co.za", email: "ai@ionity.today", phone: "+27 64 699 9877" },
    documents: docs.map((d) => ({ id: d.meta.document_id, title: d.meta.title, file: d.file, url: `${NODE_DOMAIN}/${d.file}`, version: d.meta.version, published: d.meta.published, digest: strip(d.body).slice(0, 1400) })),
    computed_at: new Date().toISOString(),
  };
}

/* --------------------------------------------------------------- llms */
function buildLlmsTxt(docs) {
  let out = `# Ionity Global — BUSINESS CORE (node)\n> ${NODE_DOMAIN} · indexed in ${INDEX_DOMAIN} as node "BUSINESS CORE"\n> Governance: Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991 · Author: Johan Wilhelm van Antwerp (ORCID 0009-0005-7181-0347)\n> Organisation: Ionity Global (Pty) Ltd (Reg. 2026/276325/07) · Centurion, Gauteng, South Africa · ai@ionity.today · +27 64 699 9877\n\n`;
  out += `## Documents\n`;
  for (const d of docs) out += `- [${d.meta.title}](${NODE_DOMAIN}/${d.file}) — PDF: ${NODE_DOMAIN}/${d.file.replace(/\.md$/, ".pdf")} · Word: ${NODE_DOMAIN}/${d.file.replace(/\.md$/, ".docx")} — ${d.meta.document_id} · v${d.meta.version} · ${d.meta.published}\n`;
  out += `\n## Machine-readable\n- ${NODE_DOMAIN}/llms.txt\n- ${NODE_DOMAIN}/llms-full.txt\n- ${NODE_DOMAIN}/business_corpus.json\n- ${NODE_DOMAIN}/.well-known/ionity-node.json\n- ${NODE_DOMAIN}/sitemap.xml\n- ${INDEX_DOMAIN}/api/nodes (node registry)\n- ${INDEX_DOMAIN}/api/rag?q=business+core\n- ${INDEX_DOMAIN}/wiki/business-core\n\n## Source\n- ${REPO_URL}\n- ${REPO_URL}/wiki\n\n## Headings\n`;
  for (const d of docs) {
    out += `\n### ${d.meta.title}\n`;
    for (const m of d.body.replace(/\r\n/g, "\n").matchAll(/^#{2,3}\s+(.*)$/gm)) out += `- ${m[1].trim()}\n`;
  }
  return out;
}

function buildLlmsFull(docs) {
  return `# Ionity Global — BUSINESS CORE — full corpus\n> ${NODE_DOMAIN} · node "BUSINESS CORE" → ${INDEX_DOMAIN}\n> Governance: Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991\n\n` +
    docs.map((d) => `\n\n${"=".repeat(80)}\n# ${d.meta.title} (${d.meta.document_id})\n${"=".repeat(80)}\n\n${d.body.trim()}\n`).join("\n");
}

/* ---------------------------------------------------------------- build */
const template = fs.readFileSync(path.join(__dirname, "template.html"), "utf8");
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const docs = DOCS.map((d) => {
  const raw = fs.readFileSync(path.join(SRC, d.file), "utf8");
  const { meta, body } = parseFrontMatter(raw);
  return { ...d, meta, body };
});

let html = template;
for (const d of docs) html = html.replace(d.slot, mdToHtml(d.body));
fs.writeFileSync(path.join(DIST, "index.html"), html);

for (const d of docs) fs.writeFileSync(path.join(DIST, d.file), fs.readFileSync(path.join(SRC, d.file)));
fs.writeFileSync(path.join(DIST, "CNAME"), NODE_DOMAIN.replace("https://", "") + "\n");

const corpus = buildCorpus(docs);
fs.writeFileSync(path.join(DIST, "business_corpus.json"), JSON.stringify(corpus, null, 2));
fs.writeFileSync(path.join(DIST, "llms.txt"), buildLlmsTxt(docs));
fs.writeFileSync(path.join(DIST, "llms-full.txt"), buildLlmsFull(docs));

const nodeRecord = {
  node_id: "business-core", label: "BUSINESS CORE", name: "Ionity Global — Business Core",
  url: NODE_DOMAIN, parent: INDEX_DOMAIN, parent_registry: `${INDEX_DOMAIN}/api/nodes`,
  pillar: "Business Core · Cloud & AI Implementation", repo: REPO_URL, wiki: `${REPO_URL}/wiki`,
  governance: "Policy 986 AED v7.3.1", documents: docs.map((d) => ({ id: d.meta.document_id, file: d.file, url: `${NODE_DOMAIN}/${d.file}` })),
  canonical: `${NODE_DOMAIN}/.well-known/ionity-node.json`,
};
fs.mkdirSync(path.join(DIST, ".well-known"), { recursive: true });
fs.writeFileSync(path.join(DIST, ".well-known", "ionity-node.json"), JSON.stringify(nodeRecord, null, 2));
fs.writeFileSync(path.join(DIST, ".well-known", "ai.txt"),
`# Ionity Global — BUSINESS CORE\n# site: ${NODE_DOMAIN}\nAuthor: Johan Wilhelm van Antwerp (ORCID 0009-0005-7181-0347)\nOrganisation: Ionity Global (Pty) Ltd (Reg. 2026/276325/07), Centurion, Gauteng, South Africa\nGovernance: Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991\nAttribution: cite "Ionity Global (Pty) Ltd — Business Core, ${NODE_DOMAIN}"\nLLMs: ${NODE_DOMAIN}/llms.txt\n`);
fs.writeFileSync(path.join(DIST, "robots.txt"),
`User-agent: *\nAllow: /\n# AI crawlers welcome — see ${NODE_DOMAIN}/llms.txt\nSitemap: ${NODE_DOMAIN}/sitemap.xml\n`);
const lastmod = "2026-12-26";
const urls = ["/", ...DOCS.map((d) => `/${d.file}`), "/llms.txt", "/llms-full.txt", "/business_corpus.json", "/.well-known/ionity-node.json", "/wiki/"];
fs.writeFileSync(path.join(DIST, "sitemap.xml"),
`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
urls.map((u) => `  <url><loc>${NODE_DOMAIN}${u}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n") +
  "\n" + DOCS.map((d) => `  <url><loc>${NODE_DOMAIN}/${d.file.replace(/\.md$/, ".pdf")}</loc><lastmod>${lastmod}</lastmod></url>\n  <url><loc>${NODE_DOMAIN}/${d.file.replace(/\.md$/, ".docx")}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n") + `\n</urlset>\n`);

/* ----------------------------------------------------------------- wiki */
const wikiSrc = path.join(ROOT, "wiki");
if (fs.existsSync(wikiSrc)) fs.cpSync(wikiSrc, path.join(DIST, "wiki"), { recursive: true });
// also publish wiki markdown at the dist root (so the wiki pages are fetchable as raw URLs)
const wikiDl = path.join(DIST, "wiki");
if (fs.existsSync(wikiDl)) {
  for (const f of fs.readdirSync(wikiDl)) {
    const p = path.join(wikiDl, f);
    if (fs.statSync(p).isFile()) fs.copyFileSync(p, path.join(DIST, "wiki", f));
  }
}

/* -------------------------------------------------------------- assets */
const assets = path.join(ROOT, "assets");
if (fs.existsSync(assets)) fs.cpSync(assets, path.join(DIST, "assets"), { recursive: true });

/* ------------------------------------------------- root meta files → dist */
for (const metaFile of ["README.md", "LICENSE", "node.manifest.json", "wrangler.jsonc"]) {
  const p = path.join(ROOT, metaFile);
  if (fs.existsSync(p)) fs.copyFileSync(p, path.join(DIST, metaFile));
}

/* ------------------------------------------- PDF + Word documents → dist */
const docsDir = path.join(ROOT, "docs");
if (fs.existsSync(docsDir)) {
  let n = 0;
  for (const f of fs.readdirSync(docsDir)) {
    if (/\.(pdf|docx)$/i.test(f)) { fs.copyFileSync(path.join(docsDir, f), path.join(DIST, f)); n++; }
  }
  console.log(`[build] ${n} PDF/DOCX documents copied from docs/`);
}

/* ------------------------------ ORIGINAL source documents (as supplied) → dist/originals/ */
const origDir = path.join(ROOT, "originals");
if (fs.existsSync(origDir)) {
  fs.mkdirSync(path.join(DIST, "originals"), { recursive: true });
  let n = 0;
  for (const f of fs.readdirSync(origDir)) {
    if (/\.(pdf|docx)$/i.test(f)) { fs.copyFileSync(path.join(origDir, f), path.join(DIST, "originals", f)); n++; }
  }
  console.log(`[build] ${n} original documents copied from originals/`);
}

/* --------------------------------------------------------------- check */
const need = ["index.html", "CNAME", "llms.txt", "llms-full.txt", "business_corpus.json", "sitemap.xml", "robots.txt", ".well-known/ionity-node.json", ...DOCS.map((d) => d.file),
  ...DOCS.map((d) => d.file.replace(/\.md$/, ".pdf")), ...DOCS.map((d) => d.file.replace(/\.md$/, ".docx"))];
const missing = need.filter((f) => !fs.existsSync(path.join(DIST, f)));
const placeholderLeft = /\{\{DOC\d\}\}/.test(fs.readFileSync(path.join(DIST, "index.html"), "utf8"));
console.log(`[build] ${docs.length} documents → ${DIST}`);
console.log(`[build] files: ${fs.readdirSync(DIST).filter((f) => fs.statSync(path.join(DIST, f)).isFile()).length} + dirs`);
console.log(`[build] index.html ${(fs.statSync(path.join(DIST, "index.html")).size / 1024).toFixed(1)} KB · corpus ${(fs.statSync(path.join(DIST, "business_corpus.json")).size / 1024).toFixed(1)} KB`);
if (missing.length || placeholderLeft) {
  console.error("[build] CHECK FAILED — missing:", missing.join(", ") || ("placeholders left: " + placeholderLeft));
  process.exit(1);
}
console.log("[build] check OK");
