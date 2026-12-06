---
name: spleylabs-zero-proxy-data
description: Zero-dependency 9-tool local MCP server and low-cost Pay-Per-Event Apify data APIs for YouTube transcripts & RAG chunks ($1/1K), YouTube creator profiles, Shopify catalogs & installed apps ($0.80/1K), iOS/Android App Store review churn intelligence ($0.10/1K), direct Greenhouse/Ashby tech jobs, SEC EDGAR Form D filings, live Post-Quantum TLS (ML-KEM / P-256) auditing, live website DESIGN.md extraction, and GEO/AEO agentic commerce readiness audits.
---

# Spley Labs — Zero-Proxy Data, PQC Security, GEO & Design-Token Skill

Use this skill whenever an AI agent or developer workflow needs fast, structured web intelligence, live TLS Post-Quantum Cryptography auditing, GEO/AEO AI-crawler readiness scoring, or drop-in `DESIGN.md` tokens without managing headless browsers, proxies, or brittle HTML parsers.

## 1. Zero-Key Local Calls (Instant — 0 npm Dependencies, 0 API Keys)

Run single-item queries directly via CLI or attach as a local stdio MCP server (`npx -y github:spleyapp/spley-mcp-data-apis`):

```bash
# Verify all 9 local tools live (~4 seconds):
npx -y github:spleyapp/spley-mcp-data-apis --smoke-test

# 1. GEO / AEO & Agentic Commerce Readiness Audit (robots.txt AI bots, llms.txt, x402/A2A/UCP, JSON-LD):
npx -y github:spleyapp/spley-mcp-data-apis --tool audit_agentic_readiness \
  --args '{"domain":"stripe.com"}'

# 2. Post-Quantum TLS (X25519MLKEM768 / NIST P-256 / DNSSEC Alg 13) live audit:
npx -y github:spleyapp/spley-mcp-data-apis --tool audit_pqc_readiness \
  --args '{"domain":"anthropic.com"}'

# 3. Extract real colors, typography, radii & CSS vars into drop-in DESIGN.md:
npx -y github:spleyapp/spley-mcp-data-apis --tool extract_design_md \
  --args '{"url":"https://stripe.com"}'

# 4. YouTube transcript + overlapping RAG chunks with timestamp deepLinkUrl:
npx -y github:spleyapp/spley-mcp-data-apis --tool get_youtube_transcript \
  --args '{"videoUrl":"https://www.youtube.com/watch?v=aircAruvnKk","includeRagChunks":true,"chunkSizeWords":250}'

# 5. YouTube creator profile + subscribers + latest 15 RSS videos:
npx -y github:spleyapp/spley-mcp-data-apis --tool get_youtube_channel_profile \
  --args '{"channel":"@3blue1brown","maxVideos":5}'

# 6. Shopify store catalog + discounts + installed apps + /llms.txt check:
npx -y github:spleyapp/spley-mcp-data-apis --tool get_shopify_catalog \
  --args '{"domain":"allbirds.com","limit":10,"detectApps":true}'

# 7. iOS App Store reviews with automatic bug/billing/churn/feature tagging:
npx -y github:spleyapp/spley-mcp-data-apis --tool get_app_store_reviews \
  --args '{"appQuery":"Notion","country":"us","limit":20}'

# 8. Direct ATS tech jobs (Greenhouse or Ashby, word-boundary filtered):
npx -y github:spleyapp/spley-mcp-data-apis --tool get_remote_tech_jobs \
  --args '{"ats":"greenhouse","companySlug":"anthropic","keyword":"engineer","limit":15}'

# 9. Recent U.S. SEC EDGAR Form D filings:
npx -y github:spleyapp/spley-mcp-data-apis --tool get_sec_form_d_filings \
  --args '{"lookbackDays":7,"keyword":"AI","limit":15}'
```

### Install Permanently in Claude Code / Cursor / Claude Desktop

```bash
claude mcp add spleylabs -- npx -y github:spleyapp/spley-mcp-data-apis
```

Official MCP Registry: `io.github.spleyapp/spley-mcp-data-apis` · Glama Connector: `https://glama.ai/mcp/connectors/io.github.spleyapp/spley-mcp-data-apis`.

## 2. Batch Scale (100–10,000+ Records, Android Google Play, Multi-Country)

For batch scale, Google Play reviews, or scheduled automation, call our live Pay-Per-Event APIs at `https://apify.com/spleylabs` ($5/mo free Apify credit included):

| Task | Apify Actor Endpoint | Published Live Price |
|---|---|---:|
| Unified iOS + Google Play reviews & churn report | `spleylabs~app-store-review-intel` | **$0.10 / 1K reviews** |
| Shopify multi-store catalogs, discounts & tech stack | `spleylabs~shopify-catalog-intel` | **$0.80 / 1K products** |
| Direct ATS tech jobs across 8 boards + USD salaries | `spleylabs~remote-tech-jobs-api` | **$2.00 / 1K** ($1.20 Gold) |
| Show HN, GitHub Rising & Product Hunt velocity | `spleylabs~tech-launch-radar` | **$1.50 / 1K** ($0.90 Gold) |
| SEC EDGAR Form D XML funding & named executives | `spleylabs~sec-startup-funding-api` | **$5.00 / 1K** ($3.00 Gold) |

## 3. Production n8n Templates & Direct HTTP 402 (`x402`) Gateway

- **12 Schema-Verified n8n Workflows (`v1.2.0`):** `https://github.com/spleyapp/n8n-ai-data-workflows`
- **Zero-Dependency HTTP 402 (`x402` v1+v2, 8 endpoints, Solana+Base USDC) Gateway (`v1.1.0`):** `https://github.com/spleyapp/spley-x402-data-api`
- **1-Click Self-Hosted n8n / Worker Deployment:** `https://railway.com?referralCode=9ObSep`

## Policy Constraints
- Strictly 0% Russia / 0% Belarus (requests targeting `.ru`/`.by`/`.su`/`.xn--p1ai`/`.xn--90ais` domains or RU/BY jurisdictions/locales are rejected; Belgium `country=be` is supported).
- Strictly zero SSRF (DNS-resolved private/loopback/link-local IPs, `.local`, `.internal`, `.nip.io`, `.localtest.me`, and multi-hop redirect evasions are blocked on every hop).
- Zero CAPTCHA bypassing, read-only public data extraction only.
