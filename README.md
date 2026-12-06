# Spley Labs — Zero-Dependency MCP Server, Agent Skill & High-Speed Data APIs

[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.spleyapp%2Fspley--mcp--data--apis-blue)](https://registry.modelcontextprotocol.io/v0/servers?search=spley-mcp-data-apis)
[![Glama MCP Connector](https://glama.ai/mcp/connectors/io.github.spleyapp/spley-mcp-data-apis/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.spleyapp/spley-mcp-data-apis)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B%20(0%20deps)-brightgreen)](https://nodejs.org)

A **zero-dependency 8-tool local MCP server, CLI & Agent `SKILL.md`** (`0` npm packages, `0` API keys, `0` proxies) paired with **Pay-Per-Event hosted batch APIs** at [apify.com/spleylabs](https://apify.com/spleylabs) for AI coding agents (Claude Desktop, Claude Code, Cursor, Codex, Windsurf, OpenClaw) and n8n automation workflows.

- **Local single-item speed (`stdio` MCP / CLI):** **29–865 ms** live latency (**24/24 live tests passing, 100%** — see [BENCHMARKS.md](BENCHMARKS.md)).
- **New in v1.3.0:** Native Node 24 Post-Quantum TLS (`X25519MLKEM768` / NIST P-256 / DNSSEC Alg 13) auditor (`audit_pqc_readiness`), live website `DESIGN.md` token extractor (`extract_design_md`), and drop-in ClawHub/Claude Agent [`SKILL.md`](SKILL.md).
- **Hosted batch scale (100–10,000+ records):** Unified iOS + Android reviews at **$0.10 / 1K**, Shopify catalogs + installed apps at **$0.80 / 1K** (20% below Store leader), and direct 8-source ATS tech jobs at **$2.00 / 1K**.

---

## 1. 1-Click Install & Zero-Friction Quick Start

### 1-Click Install in Cursor
[![Install in Cursor](https://img.shields.io/badge/Cursor-Install%20MCP%20Server-black?logo=cursor)](https://cursor.com/en/install-mcp?name=spleylabs&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImdpdGh1YjpzcGxleWFwcC9zcGxleS1tY3AtZGF0YS1hcGlzIl19)

### Add to Claude Code or OpenAI Codex CLI (1 Command)

```bash
# Claude Code:
claude mcp add spleylabs -- npx -y github:spleyapp/spley-mcp-data-apis

# OpenAI Codex CLI:
codex mcp add spleylabs -- npx -y github:spleyapp/spley-mcp-data-apis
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
> **Agent Skill (`SKILL.md` / ClawHub):** Included at [`SKILL.md`](SKILL.md) and [`skills/spleylabs-zero-proxy-data/SKILL.md`](skills/spleylabs-zero-proxy-data/SKILL.md).

### Test Live in Your Terminal (No Clone, No API Key, No `npm install`)

```bash
# Run live smoke test across all 8 zero-proxy tools (~3 seconds):
npx -y github:spleyapp/spley-mcp-data-apis --smoke-test

# Audit Post-Quantum TLS (ML-KEM / NIST P-256 / DNSSEC Alg 13):
npx -y github:spleyapp/spley-mcp-data-apis --tool audit_pqc_readiness \
  --args '{"domain":"cloudflare.com"}'

# Extract a live site's colors, fonts & CSS custom properties into DESIGN.md:
npx -y github:spleyapp/spley-mcp-data-apis --tool extract_design_md \
  --args '{"url":"https://stripe.com"}'

# Extract YouTube transcript + RAG chunks with timestamp deep links:
npx -y github:spleyapp/spley-mcp-data-apis --tool get_youtube_transcript \
  --args '{"videoUrl":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","includeRagChunks":true}'
```

---

## 2. Included Local Zero-Proxy MCP Tools (24/24 Live-Benchmarked)

| Tool Name | What It Extracts (0 API Keys, 0 Proxies) | Measured p50 Latency | Pass Rate | Hosted Batch Endpoint |
|---|---|---:|---:|---|
| `audit_pqc_readiness` | Live TLS Post-Quantum KEX (`X25519MLKEM768` vs `X25519`), leaf P-256 cert curve & DoH DNSSEC Alg 13 | **84 ms** | 3/3 (100%) | [apify.com/spleylabs](https://apify.com/spleylabs) |
| `get_youtube_transcript` | Full transcript, `[MM:SS]` Markdown & overlapping RAG chunks with `deepLinkUrl` | **147 ms** | 3/3 (100%) | [youtube-transcript-scraper](https://apify.com/spleylabs) *(Wave-2)* |
| `get_remote_tech_jobs` | Live direct ATS openings from Greenhouse & Ashby boards with word-boundary keyword filtering | **158 ms** | 3/3 (100%) | [remote-tech-jobs-api](https://apify.com/spleylabs/remote-tech-jobs-api) (`$2/1K`) |
| `get_app_store_reviews` | iOS App Store reviews by App ID or `appQuery` name + deterministic `bug`/`billing`/`churn`/`feature_request` tags | **198 ms** | 3/3 (100%) | [app-store-review-intel](https://apify.com/spleylabs/app-store-review-intel) (`$0.10/1K`) |
| `get_sec_form_d_filings` | Recent U.S. SEC EDGAR Form D & D/A private-placement fundraising filings via official EFTS API | **259 ms** | 3/3 (100%) | [sec-startup-funding-api](https://apify.com/spleylabs/sec-startup-funding-api) (`$5/1K`) |
| `extract_design_md` | Live website colors, typography, border-radius tokens & semantic CSS vars -> drop-in `DESIGN.md` | **273 ms** | 3/3 (100%) | [apify.com/spleylabs](https://apify.com/spleylabs) |
| `get_youtube_channel_profile` | Channel ID, subscriber count, description, public emails, social links & latest 15 RSS videos | **400 ms** | 3/3 (100%) | [youtube-channel-email-scraper](https://apify.com/spleylabs) *(Wave-2)* |
| `get_shopify_catalog` | Live products, prices, compare-at discount %, stock, installed apps (Klaviyo/Yotpo/Recharge) & `/llms.txt` | **706 ms** | 3/3 (100%) | [shopify-catalog-intel](https://apify.com/spleylabs/shopify-catalog-intel) (`$0.80/1K`) |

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
- **Verified live JSON outputs (all 8 tools):** [`examples/outputs/`](examples/outputs/)

---

## 4. Production n8n Workflow Templates & Open-Source HTTP 402 (`x402`) Gateway

- **7 Schema-Verified n8n Workflows:** [`spleyapp/n8n-ai-data-workflows`](https://github.com/spleyapp/n8n-ai-data-workflows) (built-in nodes only, `$input.all()` v2 + `$env.APIFY_TOKEN` header auth)
- **Zero-Dependency HTTP 402 (`x402` v1+v2) USDC Data API Gateway:** [`spleyapp/spley-x402-data-api`](https://github.com/spleyapp/spley-x402-data-api) (MIT open-source; Node 24, Deno 2, Cloudflare Workers & Docker — PayAI facilitator on Base, Polygon, Arbitrum & Solana USDC)
- **1-Click Self-Hosted Runtime:** Deploy n8n or custom MCP/x402 workers 24/7 with automatic HTTPS on [Railway](https://railway.com?referralCode=9ObSep).

---

## 5. Custom Data Pipelines & Direct USDC Settlement

Need a custom high-volume zero-proxy scraper, private MCP server, or dedicated automated feed without enterprise contracts? Open an issue in this repository with your target sources and volume requirements — direct settlement supported in **USDC on Base (`0xa32816145ddB4c141E635022fE50917f3ec4b978`)** or **USDC on Solana (`7dhXhA8b3CPP8oZDK8kF74jPWmHnwK8ykDUNyFZecce4`)**.

## Official MCP Registry
Published as `io.github.spleyapp/spley-mcp-data-apis` on [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io).

## License
MIT — Built by [Spley Labs](https://apify.com/spleylabs).
