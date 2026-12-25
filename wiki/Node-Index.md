# Node Index — BUSINESS CORE → index.ionity.co.za

The **BUSINESS CORE** node is registered in the Ionity Ecosystem Index at [https://index.ionity.co.za](https://index.ionity.co.za).

## Registration record

```json
{
  "node_id": "business-core",
  "label": "BUSINESS CORE",
  "name": "Ionity Global — Business Core",
  "url": "https://deck.ionity.co.za",
  "parent": "https://index.ionity.co.za",
  "parent_registry": "https://index.ionity.co.za/api/nodes",
  "pillar": "Business Core · Cloud & AI Implementation",
  "governance": "Policy 986 AED v7.3.1",
  "repo": "https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck",
  "wiki": "https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck/wiki"
}
```

## Index endpoints

| Endpoint | Purpose |
|---|---|
| `https://index.ionity.co.za/api/nodes` | Node registry (includes `business-core`, label `BUSINESS CORE`) |
| `https://index.ionity.co.za/api/rag?q=business+core` | RAG search — returns the `bc:digest` entry and business-core segments |
| `https://index.ionity.co.za/api/catalog` | Full catalog — includes `business_core` block and the orb node |
| `https://index.ionity.co.za/llms.txt` | Machine-readable index — BUSINESS CORE section |
| `https://index.ionity.co.za/wiki/business-core` | This node's page on the index wiki |
| `https://index.ionity.co.za/` | 3D node index — anchor link + pill for BUSINESS CORE → `https://deck.ionity.co.za` |

## How the index was updated

1. `src/public_corpus.json` — added the `business_core` block (documents, digest, URL, node id), a `rag_entries` entry `bc:digest`, an orb node `business-core` and the `index-node` in `uniform_relations`.
2. `src/ui_bundle.js` — `llms.txt` / `llms-full.txt` / sitemap add the BUSINESS CORE section; the index page adds a banner and an anchor link to `https://deck.ionity.co.za`.
3. `src/worker.js` — adds `GET /api/nodes`; deploy the worker via `wrangler deploy` to make the registry live.

## Verify

```bash
curl -s https://index.ionity.co.za/api/nodes | head
curl -s "https://index.ionity.co.za/api/rag?q=business+core" | head
curl -sI https://deck.ionity.co.za | head -1
```

---
Ionity Global (Pty) Ltd — Reg. 2026/276325/07 · Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991.
