# Spley Labs — Zero-Proxy Data APIs & MCP Servers for AI Agents

Production-grade, zero-proxy **Apify Actors & MCP tools** engineered for AI agents (Claude, Cursor, ChatGPT), n8n/Make workflows, and B2B/developer pipelines.

Every Actor returns **both** clean normalized JSON dataset items **and** a structured executive `SUMMARY` report — with sub-second zero-proxy compute (~95% cheaper than browser/residential-proxy scrapers).

## Live APIs & MCP Tools (`apify.com/spleylabs`)

| Tool | What It Extracts | Built-In Intelligence | Live Endpoint |
|---|---|---|---|
| **Remote & AI Tech Jobs API** | Direct ATS boards (Greenhouse, Ashby, Lever) + RemoteOK, Remotive, WeWorkRemotely, Arbeitnow & HN Who's Hiring | USD salary normalization, tech-stack tags, company hiring velocity summary | [apify.com/spleylabs/remote-tech-jobs-api](https://apify.com/spleylabs/remote-tech-jobs-api) |
| **App Store & Google Play Reviews Intel** | Unified iOS App Store + Android Google Play reviews by name, URL, or App ID across countries | Deterministic bug, billing, churn & feature-request tagging + version-regression alerts | [apify.com/spleylabs/app-store-review-intel](https://apify.com/spleylabs/app-store-review-intel) |
| **Shopify Catalog & Tech-Stack Intel** | Full Shopify product catalogs, variants, SKUs, prices, compare-at discounts & stock via native HTTP/2 (zero proxies) | Installed Shopify app detection (Klaviyo, Yotpo, Recharge, Shop Pay) + `llms.txt` / `/.well-known/ucp` readiness | [apify.com/spleylabs/shopify-catalog-intel](https://apify.com/spleylabs/shopify-catalog-intel) |
| **SEC EDGAR Startup Funding (Form D) API** | Live U.S. SEC Form D & D/A `primary_doc.xml` filings with hedge-fund LP noise auto-filtered | Exact USD capital raised, offering targets, SAFE/equity terms, investor counts & named executives | [apify.com/spleylabs/sec-startup-funding-api](https://apify.com/spleylabs/sec-startup-funding-api) |
| **Tech & AI Launch Radar** | Show HN, Top HN, GitHub Rising/Trending repositories & Product Hunt launches | Daily star/point velocity scoring, topic tags & fastest-rising trend report | [apify.com/spleylabs/tech-launch-radar](https://apify.com/spleylabs/tech-launch-radar) |

---

## Connect via MCP (Claude Desktop / Cursor / Windsurf)

Use Apify's hosted MCP server (`https://mcp.apify.com`) with any `spleylabs/*` Actor:

```json
{
  "mcpServers": {
    "spleylabs-data": {
      "url": "https://mcp.apify.com/?actors=spleylabs/remote-tech-jobs-api,spleylabs/sec-startup-funding-api,spleylabs/app-store-review-intel,spleylabs/shopify-catalog-intel,spleylabs/tech-launch-radar",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

## Quick cURL Example (SEC Form D Newly Funded Startups)

```bash
curl -X POST "https://api.apify.com/v2/acts/spleylabs~sec-startup-funding-api/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "lookbackDays": 7,
    "excludePooledInvestmentFunds": true,
    "maxFilings": 25
  }'
```

## Quick n8n / Make Integration
1. Add the official **Apify** node (`Run Actor and get dataset items`).
2. Select any `spleylabs/*` Actor ID (e.g. `spleylabs/sec-startup-funding-api` or `spleylabs/shopify-catalog-intel`).
3. Route the structured JSON directly to Slack, HubSpot, Clay, Postgres, or your LLM agent.

---

Built by [Spley Labs](https://apify.com/spleylabs).
