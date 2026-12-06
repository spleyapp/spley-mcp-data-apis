# Spley Labs — Zero-Proxy Data APIs & MCP Server for AI Agents

A **zero-dependency local MCP server** (`node index.mjs`) + production **Apify Cloud batch APIs** for AI agents (Claude Desktop, Cursor, Windsurf, Claude Code) and n8n/Make automation workflows.

- **Local single-item calls:** Run directly over stdio with Node.js 18+ (`0` npm dependencies, `0` API keys, `0` proxies).
- **Hosted batch scale (100–10,000+ records):** Route directly to our zero-proxy Pay-Per-Event endpoints at [apify.com/spleylabs](https://apify.com/spleylabs) (~95% cheaper than browser/residential-proxy scrapers).

## Quick Start (Local Stdio MCP — Zero Dependencies)

```bash
git clone https://github.com/spleyapp/spley-mcp-data-apis.git
```

Add to **Claude Desktop** or **Cursor** `mcp.json`:

```json
{
  "mcpServers": {
    "spleylabs-local": {
      "command": "node",
      "args": ["/path/to/spley-mcp-data-apis/index.mjs"]
    }
  }
}
```

Included local zero-proxy tools:
- `get_youtube_transcript` — Full transcript + video metadata from any YouTube URL/ID
- `get_shopify_catalog` — Live Shopify store products, variants, prices & availability
- `get_app_store_reviews` — Latest iOS App Store user reviews, ratings & versions

---

## Hosted Batch APIs & Remote MCP (`apify.com/spleylabs`)

For high-volume batch runs, multi-country extraction, and executive `SUMMARY` reports:

| Hosted Tool | What It Extracts | Built-In Intelligence | Endpoint |
|---|---|---|---|
| **Shopify Store & Product Scraper** | Full Shopify product catalogs, variants, SKUs, prices, compare-at discounts & stock (zero proxy) | Installed Shopify app detection (Klaviyo, Yotpo, Recharge, Shop Pay) + `llms.txt` readiness | [apify.com/spleylabs/shopify-catalog-intel](https://apify.com/spleylabs/shopify-catalog-intel) |
| **App Store & Google Play Reviews Scraper** | Unified iOS App Store + Android Google Play reviews by name, URL, or App ID across countries | Deterministic bug, billing, churn & feature-request tagging + version-regression alerts | [apify.com/spleylabs/app-store-review-intel](https://apify.com/spleylabs/app-store-review-intel) |
| **Remote Tech Jobs & ATS Scraper** | Direct ATS boards (Greenhouse, Ashby, Lever) + RemoteOK, Remotive, WeWorkRemotely, Arbeitnow & HN | USD salary normalization, tech-stack tags, company hiring velocity summary | [apify.com/spleylabs/remote-tech-jobs-api](https://apify.com/spleylabs/remote-tech-jobs-api) |
| **SEC EDGAR Form D & Startup Funding Scraper** | Live U.S. SEC Form D & D/A `primary_doc.xml` filings with hedge-fund LP noise filtered | Exact USD capital raised, offering targets, SAFE/equity terms, investor counts & executives | [apify.com/spleylabs/sec-startup-funding-api](https://apify.com/spleylabs/sec-startup-funding-api) |
| **GitHub Trending, HN & Product Hunt Scraper** | Show HN, Top HN, GitHub Rising/Trending repos & Product Hunt launches | Daily star/point velocity scoring, topic tags & fastest-rising trend report | [apify.com/spleylabs/tech-launch-radar](https://apify.com/spleylabs/tech-launch-radar) |

### Connect via Hosted Remote MCP (`mcp.apify.com`)

```json
{
  "mcpServers": {
    "spleylabs-cloud": {
      "url": "https://mcp.apify.com/?actors=spleylabs/shopify-catalog-intel,spleylabs/app-store-review-intel,spleylabs/remote-tech-jobs-api,spleylabs/sec-startup-funding-api,spleylabs/tech-launch-radar",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

## Official MCP Registry
Published as `io.github.spleyapp/spley-mcp-data-apis` on [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io).

## License
MIT — Built by [Spley Labs](https://apify.com/spleylabs).
