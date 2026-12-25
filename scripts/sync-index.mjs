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
import https from "node:https";
import { execFileSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "node.manifest.json"), "utf8"));
const args = new Set(process.argv.slice(2));
const ZONE_ID = process.env.CF_ZONE_ID || "d1c9e85783d714e3e3d5ebac4a558042";
const TOKEN = process.env.CF_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN || "";

function nodeGet(url, timeoutMs = 15000, redirects = 4) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { "user-agent": "ionity-business-core-sync/1.0" }, timeout: timeoutMs }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
        res.resume();
        return resolve(nodeGet(new URL(res.headers.location, url).href, timeoutMs, redirects - 1));
      }
      let text = ""; res.setEncoding("utf8");
      res.on("data", (c) => { text += c; });
      res.on("end", () => resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, text }));
    });
    req.on("timeout", () => { req.destroy(new Error("timeout")); });
    req.on("error", (e) => resolve({ ok: false, status: 0, text: String(e.message || e) }));
  });
}

async function get(url, timeoutMs = 15000) {
  // Node fetch first; fall back to node:https, then to PowerShell (Windows) where Node TLS egress is blocked.
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { "user-agent": "ionity-business-core-sync/1.0" } });
    const text = await r.text();
    return { ok: r.ok, status: r.status, text };
  } catch {
    /* fall through */
  } finally {
    clearTimeout(t);
  }
  const viaHttps = await nodeGet(url, timeoutMs);
  if (viaHttps.status > 0) return viaHttps;
  if (process.platform === "win32") {
    try {
      const ps = `try { $r = Invoke-WebRequest -Uri '${url.replace(/'/g, "''")}' -UseBasicParsing -TimeoutSec ${Math.round(timeoutMs / 1000)}; [Console]::Out.Write([int]$r.StatusCode + "\`n" + $r.Content) } catch { [Console]::Out.Write(("0\`n" + $_.Exception.Message)) }`;
      const out = execFileSync("powershell", ["-NoProfile", "-Command", ps], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: timeoutMs + 5000 });
      const nl = out.indexOf("\n");
      const status = Number(out.slice(0, nl).trim()) || 0;
      return { ok: status >= 200 && status < 400, status, text: out.slice(nl + 1) };
    } catch (e) {
      return { ok: false, status: 0, text: String(e.message || e) };
    }
  }
  return viaHttps;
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
