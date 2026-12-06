# Spley Labs — Zero-Dependency MCP Server & High-Speed Data APIs

[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.spleyapp%2Fspley--mcp--data--apis-blue)](https://registry.modelcontextprotocol.io/v0/servers?search=spley-mcp-data-apis)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B%20(0%20deps)-brightgreen)](https://nodejs.org)

A **zero-dependency local MCP server & CLI** (6 live data tools, `0` npm packages, `0` API keys, `0` proxies) paired with **Pay-Per-Event hosted batch APIs** at [apify.com/spleylabs](https://apify.com/spleylabs) for AI agents (Claude Desktop, Claude Code, Cursor, Windsurf) and n8n/Make automation workflows.

- **Local single-item speed (`stdio` MCP / CLI):** **36–1,109 ms** live latency (**18/18 live tests passing, 100%** — see [BENCHMARKS.md](BENCHMARKS.md)).
- **Hosted batch scale (100–10,000+ records):** Unified iOS + Android reviews at **$0.10 / 1K**, YouTube transcripts & RAG chunks at **$2.00 / 1K** (5x cheaper than `$10/1K` incumbents), and YouTube creator emails at **$2.00 / 1K** (60x cheaper than `$120/1K` incumbents).

---

## 1. Zero-Friction Quick Start (No Clone, No API Key, No `npm install`)

### Test Live in Your Terminal (1 Command)

```bash
# Run live smoke test across all 6 zero-proxy tools (~2 seconds):
npx -y github:spleyapp/spley-mcp-data-apis --smoke-test

# Extract YouTube transcript + RAG chunks with timestamp deep links:
npx -y github:spleyapp/spley-mcp-data-apis --tool get_youtube_transcript \
  --args '{"videoUrl":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","includeRagChunks":true}'

# Inspect a Shopify store catalog, discounts, installed apps & /llms.txt readiness:
npx -y github:spleyapp/spley-mcp-data-apis --tool get_shopify_catalog \
  --args '{"domain":"allbirds.com","limit":5}'
```

### Add to Claude Code (1 Command)

```bash
claude mcp add spleylabs -- npx -y github:spleyapp/spley-mcp-data-apis
```

### Add to Claude Desktop, Cursor, or Windsurf (`mcp.json`)

```json
{
  "mcpServers": {
    "spleylabs-local": {
      "command": "npx",
      "args": ["-y", "github:spleyapp/spley-mcp-data-apis"]
    }
  }
}
```

> **1-Click Claude Desktop Bundle (`.mcpb`):** Download `spley-mcp-data-apis.mcpb` from [GitHub Releases](https://github.com/spleyapp/spley-mcp-data-apis/releases) and double-click to install.

---

## 2. Included Local Zero-Proxy MCP Tools (Live-Benchmarked)

| Tool Name | What It Extracts (0 API Keys, 0 Proxies) | Measured p50 Latency | Pass Rate | Hosted Batch Endpoint |
|---|---|---:|---:|---|
| `get_youtube_transcript` | Full transcript, `[MM:SS]` Markdown & overlapping RAG chunks with `deepLinkUrl` | **197 ms** | 3/3 (100%) | [youtube-transcript-scraper](https://apify.com/spleylabs) *(Wave-2)* |
| `get_youtube_channel_profile` | Channel ID, subscriber count, description, public emails, social links & latest 15 RSS videos | **350 ms** | 3/3 (100%) | [youtube-channel-email-scraper](https://apify.com/spleylabs) *(Wave-2)* |
| `get_shopify_catalog` | Live products, prices, compare-at discount %, stock, installed apps (Klaviyo/Yotpo/Recharge) & `/llms.txt` | **779 ms** | 3/3 (100%) | [shopify-catalog-intel](https://apify.com/spleylabs/shopify-catalog-intel) |
| `get_app_store_reviews` | iOS App Store reviews by App ID or `appQuery` name + deterministic `bug`/`billing`/`churn`/`feature_request` tags | **60 ms** | 3/3 (100%) | [app-store-review-intel](https://apify.com/spleylabs/app-store-review-intel) |
| `get_remote_tech_jobs` | Live direct ATS openings from Greenhouse & Ashby boards with word-boundary keyword filtering | **160 ms** | 3/3 (100%) | [remote-tech-jobs-api](https://apify.com/spleylabs/remote-tech-jobs-api) |
| `get_sec_form_d_filings` | Recent U.S. SEC EDGAR Form D & D/A private-placement fundraising filings via official EFTS API | **542 ms** | 3/3 (100%) | [sec-startup-funding-api](https://apify.com/spleylabs/sec-startup-funding-api) |

Full methodology, live Apify Cloud Run IDs, and Apify Store incumbent pricing comparisons: **[BENCHMARKS.md](BENCHMARKS.md)** · Raw JSON proof: **[bench/benchmark-results.json](bench/benchmark-results.json)**.

---

## 3. Hosted Remote MCP & Batch REST APIs (`apify.com/spleylabs`)

Need multi-country Android + iOS reviews, 1,000+ store SKUs, scheduled daily runs, or automatic residential fallback? Connect directly to our hosted Streamable HTTP MCP endpoint or REST API ($5/mo free Apify credits included for testing):

### Connect via Hosted Remote MCP (`mcp.apify.com`)

```json
{
  "mcpServers": {
    "spleylabs-cloud": {
      "url": "https://mcp.apify.com/?actors=spleylabs/app-store-review-intel,spleylabs/shopify-catalog-intel,spleylabs/remote-tech-jobs-api,spleylabs/sec-startup-funding-api,spleylabs/tech-launch-radar",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Copy-Paste `curl` (Synchronous JSON Dataset)

```bash
# Unified iOS App Store + Google Play 1-2 star churn reviews ($0.10 / 1K reviews):
curl -s -X POST \
  "https://api.apify.com/v2/acts/spleylabs~app-store-review-intel/run-sync-get-dataset-items" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "store": "both",
    "appQuery": "Notion",
    "appleAppId": "",
    "googleAppId": "",
    "countries": ["us"],
    "maxReviewsPerStore": 25,
    "minRating": 1,
    "maxRating": 2
  }'
```

### Copy-Paste Node.js & Python (Zero Dependencies)

Verified runnable scripts are included in [`examples/`](examples/):

- **Node.js 18+:** [`examples/quickstart.mjs`](examples/quickstart.mjs) (`node examples/quickstart.mjs`)
- **Python 3.9+:** [`examples/quickstart.py`](examples/quickstart.py) (`python3 examples/quickstart.py`)
- **Verified live JSON outputs:** [`examples/outputs/`](examples/outputs/)

---

## 4. Production n8n Workflow Templates & Self-Hosting

Looking for copy-paste-importable n8n automations (YouTube RAG chunk ingestion, Shopify price-drop Slack alerts, 1–2★ App Store churn triage, Greenhouse/Ashby job digests)?

- **7 Schema-Validated n8n Templates:** [`spleyapp/n8n-ai-data-workflows`](https://github.com/spleyapp/n8n-ai-data-workflows)
- **Self-Host n8n or Custom MCP Workers in 1 Click:** Deploy with automatic HTTPS and zero server ops on [Railway](https://railway.com?referralCode=9ObSep).

---

## 5. Custom Data Pipelines & Direct USDC Settlement

Need a custom high-volume zero-proxy scraper, private MCP server, or dedicated pay-per-request HTTP 402 (`x402`) data feed without enterprise contracts? Open an issue in this repository with your target sources and volume requirements.

- **Direct Crypto Settlement:** USDC on Base (`0xa32816145ddB4c141E635022fE50917f3ec4b978`) or USDC on Solana (`7dhXhA8b3CPP8oZDK8kF74jPWmHnwK8ykDUNyFZecce4`).
- **Self-Hosted Runtime:** Run custom MCP workers or n8n pipelines 24/7 with automatic HTTPS on [Railway](https://railway.com?referralCode=9ObSep).

## Official MCP Registry
Published as `io.github.spleyapp/spley-mcp-data-apis` on [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io).

## License
MIT — Built by [Spley Labs](https://apify.com/spleylabs).
