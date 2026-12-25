#!/usr/bin/env node
/**
 * IONITY GLOBAL — BUSINESS CORE node sync helper
 *
 *   node scripts/sync-index.mjs            # print node manifest + registry/index status
 *   node scripts/sync-index.mjs --purge    # also purge the Cloudflare cache for deck.ionity.co.za/*
 *                                          # (needs CF_API_TOKEN with "Zone:Cache Purge" and CF_ZONE_ID)
 *   node scripts/sync-index.mjs --json     # machine-readable status
 *
 * Index registration itself lives in Ionity-Global/ionity-public-rag-index:
 *   src/public_corpus.json  -> "business_core" block, rag entry bc:digest, orb node business-core
 *   src/ui_bundle.js        -> llms.txt / llms-full.txt / index banner + anchor link
 *   src/worker.js           -> GET /api/nodes
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "node.manifest.json"), "utf8"));
const args = new Set(process.argv.slice(2));
const ZONE_ID = process.env.CF_ZONE_ID || "d1c9e85783d714e3e3d5ebac4a558042";
const TOKEN = process.env.CF_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN || "";

async function get(url, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { "user-agent": "ionity-business-core-sync/1.0" } });
    const text = await r.text();
    return { ok: r.ok, status: r.status, text };
  } catch (e) {
    return { ok: false, status: 0, text: String(e.message || e) };
  } finally {
    clearTimeout(t);
  }
}

const status = { node: manifest.node_id, label: manifest.label, url: manifest.url, parent: manifest.parent };

status.deck = (await get(manifest.url)).status;
status.deck_llms = (await get(`${manifest.url}/llms.txt`)).status;

const nodes = await get(manifest.parent_registry);
status.registry = nodes.status;
status.registered_in_registry = nodes.ok && nodes.text.includes("business-core") && nodes.text.includes("BUSINESS CORE");

const rag = await get(`${manifest.parent}${"/api/rag?q=business+core&limit=3"}`);
status.rag = rag.status;
status.rag_has_business_core = rag.ok && /business[ _-]?core/i.test(rag.text);

const idxWiki = await get(`${manifest.parent}/wiki/business-core`);
status.index_wiki = idxWiki.status;

if (args.has("--purge")) {
  if (!TOKEN) {
    status.purge = "skipped (CF_API_TOKEN not set)";
  } else {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/purge_cache`, {
        method: "POST",
        headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
        body: JSON.stringify({ files: [`${manifest.url}/`, `${manifest.url}/llms.txt`, `${manifest.url}/business_corpus.json`, `${manifest.url}/wiki/`] }),
      });
      const j = await r.json();
      status.purge = j.success ? "purged" : `failed: ${JSON.stringify(j.errors || j)}`;
    } catch (e) {
      status.purge = `failed: ${e.message}`;
    }
  }
}

if (args.has("--json")) console.log(JSON.stringify(status, null, 2));
else {
  console.log("IONITY GLOBAL — BUSINESS CORE node");
  console.log(`  node: ${manifest.label} (${manifest.node_id}) -> ${manifest.url}`);
  console.log(`  deck site: ${status.deck} · llms.txt: ${status.deck_llms}`);
  console.log(`  index registry ${manifest.parent_registry}: HTTP ${status.registry} · registered: ${status.registered_in_registry}`);
  console.log(`  index RAG: HTTP ${status.rag} · business core found: ${status.rag_has_business_core}`);
  console.log(`  index wiki /wiki/business-core: HTTP ${status.index_wiki}`);
  if (status.purge) console.log(`  cloudflare purge: ${status.purge}`);
}
if (!args.has("--soft") && status.deck === 0) process.exitCode = 2;
