# Spley Labs — Live Latency, Reliability & Cost-Per-1K Benchmarks (v1.4.0)

> **Empirically verified on `2026-12-06T02:25:31Z`** on Node.js `v24.21.0` (`darwin-arm64`) against live upstream endpoints and Apify Cloud.
> Reproduce these numbers on your own machine in ~6 seconds with zero API keys:
>
> ```bash
> npm run bench
> # Or include live Apify Cloud runs:
> APIFY_TOKEN=apify_api_xxx node bench/run-benchmarks.mjs --include-cloud
> ```
> Raw machine-readable evidence is committed in [`bench/benchmark-results.json`](bench/benchmark-results.json) and trimmed live JSON responses across all **9 tools** in [`examples/outputs/`](examples/outputs/).

---

## 1. Local Zero-Proxy MCP Server (`stdio`, JSON-RPC 2.0, 0 npm Dependencies)

**24 / 24** live tool calls passed (**100.0% pass rate**) across 8 non-throttled tools over a spawned `node index.mjs` MCP stdio process (`initialize` handshake: **23 ms**, **9 tools** registered). Plus **18 / 18** adversarial policy & SSRF checks verified immediate rejection of Russia/Belarus locales/domains (`.ru`/`.by`/`.su`/`.xn--p1ai`/`.xn--90ais`/`ru-*`/`be`, while Belgium `country: "be"` is allowed) and DNS-resolved private/loopback/link-local/redirect SSRF hosts (`127.0.0.1`, `169.254.169.254`, `localtest.me`, `10.0.0.1.nip.io`, `file://`).

> **Honest Rate-Limit Telemetry (`get_shopify_catalog`):** In this single-IP run (`02:25:31Z`), `get_shopify_catalog` passed **1/1 live smoke (`470 ms` on `allbirds.com` at `02:23:47Z`)** and **3/3 (`706 ms` p50 in v1.3.0 at `02:08:15Z`)**, then tripped Shopify's Cloudflare edge IP-level `HTTP 429` (`cf-mitigated: challenge`) burst window after repeated local tests from the same IP (`0/3` in this exact burst). We intentionally **never bypass anti-bot challenges** — on the exact same run, our hosted multi-IP Apify Cloud actor [`spleylabs/shopify-catalog-intel`](https://apify.com/spleylabs/shopify-catalog-intel) (`$0.80/1K`) succeeded cleanly in **2.83 s** (`25` live `brooklinen.com` SKUs, runId `orAMq02UuEryl4iVR`).

| MCP Tool | Live Test Cases (3 Diverse Inputs Each) | Pass Rate (`02:25Z`) | p50 Latency | p95 Latency | Avg Payload |
|---|---|---:|---:|---:|---:|
| `get_app_store_reviews` | ChatGPT US (`6448311069`), Notion US (`appQuery` auto-resolve), Duolingo GB (`570060128`) | **3/3 (100%)** | **40 ms** | **73 ms** | 7,152 B |
| `audit_pqc_readiness` | `anthropic.com` (85), `cloudflare.com` (75, DNSSEC Alg 13), `stripe.com` (35, classical `X25519`) | **3/3 (100%)** | **90 ms** | **169 ms** | 825 B |
| `get_remote_tech_jobs` | Greenhouse `anthropic` (`engineer`), Greenhouse `cloudflare` (`security`), Ashby `linear` | **3/3 (100%)** | **166 ms** | **399 ms** | 3,097 B |
| `get_youtube_transcript` | Rick Astley (music), 3Blue1Brown (lecture), Karpathy 1h LLM talk (1,704 segments / 144KB) | **3/3 (100%)** | **202 ms** | **220 ms** | 65,005 B |
| `extract_design_md` | `stripe.com` (37 tokens), `vercel.com` (40 tokens), `resend.com` (40 tokens -> `DESIGN.md`) | **3/3 (100%)** | **385 ms** | **595 ms** | 5,291 B |
| `get_youtube_channel_profile` | `@3blue1brown`, `@mkbhd`, `@Fireship` (stats + latest RSS videos) | **3/3 (100%)** | **397 ms** | **603 ms** | 1,781 B |
| `audit_agentic_readiness` | `stripe.com` (80/A), `anthropic.com` (55/C), `allbirds.com` (55/C, AI bots + `/llms.txt` + JSON-LD) | **3/3 (100%)** | **466 ms** | **1,191 ms** | 681 B |
| `get_sec_form_d_filings` | SEC EDGAR EFTS 7d all, 14d `AI`, 30d `Robotics` | **3/3 (100%)** | **525 ms** | **575 ms** | 1,825 B |
| `get_shopify_catalog` | `allbirds.com`, `brooklinen.com`, `taylorstitch.com` *(local IP hit Shopify `429` burst; see Cloud row below)* | **0/3 local** *(1/1 smoke; 3/3 v1.3.0)* | `706 ms` *(v1.3.0)* | `865 ms` *(v1.3.0)* | 4,131 B |

### Per-Case Highlights (Measured Live)
- **Stripe Agentic / GEO Readiness (`stripe.com`)**: Verified **6/6 AI crawlers allowed**, real `/llms.txt`, and `Organization` JSON-LD (**80/100, Grade A**) in **466 ms** (zero API key, zero browser).
- **Cloudflare PQC Audit (`cloudflare.com`)**: Detected hybrid **`X25519MLKEM768`**, leaf cert `prime256v1`, and **DNSSEC Alg 13 (`ECDSAP256SHA256`)** via native Node 24 `node:tls` + DoH in **57 ms**.
- **Andrej Karpathy 1-Hour "Intro to LLMs" (`zjkBMFhNj_g`)**: Extracted **1,704 caption segments (144,562 B)** with timestamped Markdown in **174 ms**.
- **Resend `DESIGN.md` Extraction (`resend.com`)**: Extracted **40 live design tokens** (colors, typography, semantic CSS custom properties) and generated drop-in `DESIGN.md` in **289 ms**.

---

## 2. Hosted Apify Cloud Batch APIs (`apify.com/spleylabs`) — Live Cloud Telemetry (5/5 SUCCEEDED)

For batch scale (100–10,000+ records), Google Play + multi-country coverage, automatic multi-IP rotation (eliminating local Shopify `429` limits), and scheduled n8n/MCP pipelines, every core workflow maps to a Pay-Per-Event (PPE) Apify Actor.

| Hosted Actor | Availability | Verified Live Run ID (`02:25Z`) | Items | Wall Time | Cloud Compute Cost | Published PPE Price |
|---|---|---|---:|---:|---:|---:|
| [`spleylabs/app-store-review-intel`](https://apify.com/spleylabs/app-store-review-intel) | **Live Public** | `6KjoI2Pd3B4orIDrR` | 50 (iOS + Android) | **3.21 s** | `$0.000090` | **$0.10 / 1K reviews** |
| [`spleylabs/shopify-catalog-intel`](https://apify.com/spleylabs/shopify-catalog-intel) | **Live Public** | `orAMq02UuEryl4iVR` | 25 `brooklinen.com` SKUs | **2.83 s** | `$0.000091` | **$0.80 / 1K products** |
| [`spleylabs/remote-tech-jobs-api`](https://apify.com/spleylabs/remote-tech-jobs-api) | **Live Public** | `YsDtbNU2UWvyLe6e0` | 25 ATS jobs | **2.48 s** | `$0.000112` | **$2.00 / 1K** ($1.20 Gold) |
| [`spleylabs/youtube-transcript-scraper`](https://apify.com/spleylabs) | Wave-2 (2026-12-06 15:52 UTC) | `XnUgllA3QWv5Xi0oP` | 2 videos + RAG chunks | **2.42 s** | `$0.000080` | **$1.00 / 1K videos** |
| [`spleylabs/youtube-channel-email-scraper`](https://apify.com/spleylabs) | Wave-3 (2026-12-07 15:52 UTC) | `aMhJNFWlKO6tXyPnW` | 2 channels + RSS (`UCYO_jab_esuFRV4b17AJtAw`) | **3.19 s** | `$0.000091` | **$2.00 / 1K channels** |

---

## 3. Cost-Per-1K Comparison vs. Live Apify Store Incumbents

Pricing below was queried live from `https://api.apify.com/v2/store` on **2026-12-06** (exact JSON preserved in [`bench/benchmark-results.json`](bench/benchmark-results.json)).

| Category | Spley Labs PPE Price | Top Apify Store Incumbents (Live Store API, 2026-12-06) | Savings / Differentiation |
|---|---:|---|---|
| **App Store & Google Play Reviews** | **$0.10 / 1K reviews** | `thewolves/appstore-reviews-scraper`: **$0.10 / 1K** (iOS only)<br>`automation-lab/apple-app-store-scraper`: **$1.15 / 1K** (iOS only) | Matches #1 lowest iOS price while unifying **both iOS + Android** + deterministic bug/billing/churn tags |
| **Shopify Store Products** | **$0.80 / 1K products** | `autofacts/shopify`: **$1.00 / 1K** (`+$0.001` real-inventory / `$0.001` recommends)<br>`automation-lab/shopify-scraper`: **$3.00 / 1K** + `$0.005` start | **20% cheaper** than #1 Store leader + built-in installed app detection (Klaviyo, Yotpo, Recharge) + `/llms.txt` check |
| **Direct ATS Tech Jobs** | **$2.00 / 1K** ($1.20 Gold) | `fantastic-jobs/greenhouse-jobs-api`: **$2.00 / 1K** (Greenhouse only)<br>`jobo.world/greenhouse-jobs-scraper-api`: **$4.00 / 1K** (Greenhouse only) | **8 live sources** (Greenhouse + Ashby + Lever + RemoteOK + Remotive + WWR + Arbeitnow + HN) + USD salary normalization |
| **YouTube Transcripts & RAG** | **$1.00 / 1K videos** | `pintostudio/youtube-transcript-scraper`: **$10.00 / 1K** (`$0.01/item`)<br>`johnvc/YoutubeTranscripts`: **$2.75–$5.75 / 1K** | **10x cheaper** than `pintostudio`, **2.75x–5.75x cheaper** than `johnvc`; includes overlapping RAG chunks with `deepLinkUrl` + Markdown + SRT |
| **YouTube Channel & Emails** | **$2.00 / 1K channels** | `dataovercoffee/Youtube-Channel-Business-Email-Scraper`: **$120.00 / 1K** (`$0.12/item` + `$0.28` surcharge)<br>`lurkapi/youtube-channel-email-scraper`: **$5.00–$6.00 / 1K** + `$0.05/search` | **60x cheaper** than `dataovercoffee`, **2.5–3x cheaper** than `lurkapi`; includes 15 latest RSS videos |

---

## 4. Verified Sample Outputs (All 9 Tools)

Saved verbatim from live runs in [`examples/outputs/`](examples/outputs/), including [`examples/outputs/audit_agentic_readiness.json`](examples/outputs/audit_agentic_readiness.json) (`stripe.com` 80/100 Grade A in `466 ms`) and [`examples/outputs/audit_pqc_readiness.json`](examples/outputs/audit_pqc_readiness.json) (`anthropic.com` `X25519MLKEM768` in `90 ms`).
