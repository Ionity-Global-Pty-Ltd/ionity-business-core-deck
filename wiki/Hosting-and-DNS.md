# Hosting & DNS — deck.ionity.co.za

> Canonical document: [`03_GITHUB_DELIVERY_AND_HOSTING_README.md`](https://deck.ionity.co.za/03_GITHUB_DELIVERY_AND_HOSTING_README.md) · `ION-DECK-DELIVERY-2026-001`

## Stack

| Layer | Value |
|---|---|
| Source of truth | GitHub repository [`Ionity-Global-Pty-Ltd/ionity-business-core-deck`](https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck) |
| Hosting | GitHub Pages — `ionity-global-pty-ltd.github.io/ionity-business-core-deck/` (site is in `dist/`) |
| Custom domain | `deck.ionity.co.za` (`CNAME` file in the repo + GitHub Pages custom domain) |
| DNS + edge | Cloudflare zone `ionity.co.za` (`d1c9e85783d714e3e3d5ebac4a558042`) |
| Deployment | GitHub Actions `.github/workflows/deploy-pages.yml` on push to `main` |
| TLS | GitHub Pages certificate (Full SSL on Cloudflare; `always_use_https` on) |

## DNS records (Cloudflare)

| Type | Name | Content | Proxy | TTL |
|---|---|---|---|---|
| CNAME | `deck` | `ionity-global-pty-ltd.github.io` | Proxied | Auto |
| TXT | `_github-pages-challenge-ionity-global-pty-ltd.deck` | value from GitHub Pages settings | DNS only | Auto |

> Do **not** add an `AAAA 100::` record for `deck` — GitHub Pages needs the CNAME pattern (same as `www`).

## Runbook

```bash
node site/build.mjs                       # rebuild dist/
node site/build.mjs --check               # build + validate
git add -A && git commit -m "docs: update" && git push   # Actions deploys
```

**Cloudflare cache:** purge `https://deck.ionity.co.za/*` after a deploy (dashboard → Caching → Purge, or `node scripts/sync-index.mjs --purge` with `CF_API_TOKEN` + `CF_ZONE_ID`).

## Wiki publishing

```bash
git clone https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck.wiki.git
cp wiki/*.md ionity-business-core-deck.wiki/
cd ionity-business-core-deck.wiki && git add . && git commit -m "wiki: BUSINESS CORE" && git push
```

---


# IONITY GLOBAL — GITHUB DELIVERY & HOSTING

**Repository:** [`Ionity-Global-Pty-Ltd/ionity-business-core-deck`](https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck)
**Live site:** [https://deck.ionity.co.za](https://deck.ionity.co.za)
**Indexed at:** [https://index.ionity.co.za](https://index.ionity.co.za) — node **BUSINESS CORE**
**Wiki:** [github.com/…/wiki](https://github.com/Ionity-Global-Pty-Ltd/ionity-business-core-deck/wiki)
