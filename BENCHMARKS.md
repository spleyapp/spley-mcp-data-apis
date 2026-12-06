# Spley Labs — Live Latency, Reliability & Cost-Per-1K Benchmarks (v1.3.0)

> **Empirically verified on `2026-12-06T02:08:15Z`** on Node.js `v24.21.0` (`darwin-arm64`) against live upstream endpoints and Apify Cloud.
> Reproduce these numbers on your own machine in ~5 seconds with zero API keys:
>
> ```bash
> npm run bench
> # Or include live Apify Cloud runs:
> APIFY_TOKEN=apify_api_xxx node bench/run-benchmarks.mjs --include-cloud
> ```
> Raw machine-readable evidence is committed in [`bench/benchmark-results.json`](bench/benchmark-results.json) and trimmed live JSON responses in [`examples/outputs/`](examples/outputs/).

---

## 1. Local Zero-Proxy MCP Server (`stdio`, JSON-RPC 2.0, 0 npm Dependencies)

All **24 / 24** live tool calls passed (**100.0% pass rate**) over an actual spawned `node index.mjs` MCP stdio process (`initialize` handshake: **21 ms**). Plus **14 / 14** adversarial policy & SSRF checks verified immediate rejection of Russia/Belarus locales/domains (`.ru`/`.by`/`ru-*`/`be`, while Belgium `country: "be"` is allowed) and internal/SSRF hosts (`metadata.google.internal`, `.local`, `127.0.0.1.nip.io`, `169.254.169.254`). Zero API keys, zero proxies, zero headless browsers.

| MCP Tool | Live Test Cases (3 Diverse Inputs Each) | Pass Rate | p50 Latency | p95 Latency | Avg Payload |
|---|---|---:|---:|---:|---:|
| `audit_pqc_readiness` | `anthropic.com`, `cloudflare.com` (DNSSEC Alg 13), `stripe.com` (classical `X25519`) | **3/3 (100%)** | **84 ms** | **92 ms** | 825 B |
| `get_youtube_transcript` | Rick Astley (music), 3Blue1Brown (lecture), Karpathy 1h LLM talk (1,704 segments / 144KB) | **3/3 (100%)** | **147 ms** | **204 ms** | 65,005 B |
| `get_remote_tech_jobs` | Greenhouse `anthropic` (`engineer`), Greenhouse `cloudflare` (`security`), Ashby `linear` | **3/3 (100%)** | **158 ms** | **388 ms** | 3,097 B |
| `get_app_store_reviews` | ChatGPT US (`6448311069`), Notion US (`appQuery` auto-resolve), Duolingo GB (`570060128`) | **3/3 (100%)** | **198 ms** | **251 ms** | 7,152 B |
| `get_sec_form_d_filings` | SEC EDGAR EFTS 7d all, 14d `AI`, 30d `Robotics` | **3/3 (100%)** | **259 ms** | **323 ms** | 1,825 B |
| `extract_design_md` | `stripe.com` (37 tokens), `vercel.com` (40 tokens), `resend.com` (40 tokens -> `DESIGN.md`) | **3/3 (100%)** | **273 ms** | **385 ms** | 5,291 B |
| `get_youtube_channel_profile` | `@3blue1brown`, `@mkbhd`, `@Fireship` (stats + latest RSS videos) | **3/3 (100%)** | **400 ms** | **538 ms** | 1,781 B |
| `get_shopify_catalog` | `allbirds.com`, `brooklinen.com`, `taylorstitch.com` (10 products + apps + `/llms.txt`) | **3/3 (100%)** | **706 ms** | **865 ms** | 4,131 B |

### Per-Case Highlights (Measured Live)
- **Cloudflare PQC Audit (`cloudflare.com`)**: Detected hybrid **`X25519MLKEM768`**, leaf cert `prime256v1`, and **DNSSEC Alg 13 (`ECDSAP256SHA256`)** via native Node 24 `node:tls` + DoH in **29 ms**.
- **Andrej Karpathy 1-Hour "Intro to LLMs" (`zjkBMFhNj_g`)**: Extracted **1,704 caption segments (144,562 B)** with timestamped Markdown in **147 ms**.
- **Vercel & Resend `DESIGN.md` Extraction**: Extracted **40 live design tokens** (colors, typography, semantic CSS custom properties) and generated drop-in `DESIGN.md` in **272–273 ms**.
- **Allbirds (`allbirds.com`)**: Extracted **10 live products** (9 in-stock, 3 discounted) + detected **`Yotpo`, `Shop Pay`** + verified **`/llms.txt: true`** in **461 ms**.

---

## 2. Hosted Apify Cloud Batch APIs (`apify.com/spleylabs`) — Live Cloud Telemetry

For batch scale (100–10,000+ records), Google Play + multi-country coverage, automatic residential fallback, and scheduled n8n/MCP pipelines, every core workflow maps to a Pay-Per-Event (PPE) Apify Actor.

| Hosted Actor | Availability | Verified Live Run ID | Items | Wall Time | Cloud Compute Cost | Published PPE Price |
|---|---|---|---:|---:|---:|---:|
| [`spleylabs/app-store-review-intel`](https://apify.com/spleylabs/app-store-review-intel) | **Live Public** | `OTe6LWBmuLCkhLCWN` | 50 (iOS + Android) | 5.15 s | `$0.000117` | **$0.10 / 1K reviews** |
| [`spleylabs/shopify-catalog-intel`](https://apify.com/spleylabs/shopify-catalog-intel) | **Live Public** | `caYOLDzMndRSUFOuA` | 25 products | 3.99 s | `$0.000101` | **$0.80 / 1K products** |
| [`spleylabs/remote-tech-jobs-api`](https://apify.com/spleylabs/remote-tech-jobs-api) | **Live Public** | `4ju7zet8fhZGYtkcp` | 25 ATS jobs | 4.00 s | `$0.000152` | **$2.00 / 1K** ($1.20 Gold) |
| [`spleylabs/youtube-transcript-scraper`](https://apify.com/spleylabs) | Wave-2 (2026-12-06 15:52 UTC) | `89eleDeUgwxYHXK23` | 2 videos + RAG chunks | 43.66 s *(incl. residential fallback)* | `$0.000836` | **$2.00 / 1K videos** *(pre-launch)* |
| [`spleylabs/youtube-channel-email-scraper`](https://apify.com/spleylabs) | Wave-2 (2026-12-06 15:52 UTC) | `wuIMAdy0p8PAXLS5Y` | 2 channels + RSS (`UCYO_jab_esuFRV4b17AJtAw`) | 3.86 s | `$0.000102` | **$2.00 / 1K channels** |

---

## 3. Cost-Per-1K Comparison vs. Live Apify Store Incumbents

Pricing below was queried live from `https://api.apify.com/v2/store` on **2026-12-06** (exact JSON preserved in [`bench/benchmark-results.json`](bench/benchmark-results.json)).

| Category | Spley Labs PPE Price | Top Apify Store Incumbents (Live Store API, 2026-12-06) | Savings / Differentiation |
|---|---:|---|---|
| **App Store & Google Play Reviews** | **$0.10 / 1K reviews** | `thewolves/appstore-reviews-scraper`: **$0.10 / 1K** (iOS only, 643 u/30d)<br>`automation-lab/apple-app-store-scraper`: **$1.15 / 1K** (iOS only, 273 u/30d) | Matches #1 lowest iOS price while unifying **both iOS + Android** + deterministic bug/billing/churn tags |
| **Shopify Store Products** | **$0.80 / 1K products** | `autofacts/shopify`: **$1.00 / 1K** (`+$0.001` real-inventory / `$0.001` recommends, 187 u/30d)<br>`automation-lab/shopify-scraper`: **$3.00 / 1K** + `$0.005` start | **20% cheaper** than #1 Store leader + built-in installed app detection (Klaviyo, Yotpo, Recharge) + `/llms.txt` check |
| **Direct ATS Tech Jobs** | **$2.00 / 1K** ($1.20 Gold) | `fantastic-jobs/greenhouse-jobs-api`: **$2.00 / 1K** (Greenhouse only, 103 u/30d)<br>`jobo.world/greenhouse-jobs-scraper-api`: **$4.00 / 1K** (Greenhouse only, 32 u/30d) | **8 live sources** (Greenhouse + Ashby + Lever + RemoteOK + Remotive + WWR + Arbeitnow + HN) + USD salary normalization |
| **YouTube Transcripts & RAG** | **$2.00 / 1K videos** | `pintostudio/youtube-transcript-scraper`: **$10.00 / 1K** (`$0.01/item`, 2,619 u/30d)<br>`johnvc/YoutubeTranscripts`: **$2.75–$5.75 / 1K** (`$0.00275` processed + `$0.003` metadata, 8,115 u/30d) | **5x cheaper** than `pintostudio`; includes overlapping RAG chunks with `deepLinkUrl` + Markdown + SRT |
| **YouTube Channel & Emails** | **$2.00 / 1K channels** | `dataovercoffee/Youtube-Channel-Business-Email-Scraper`: **$120.00 / 1K** (`$0.12/item` + `$0.28` fresh surcharge, 303 u/30d)<br>`lurkapi/youtube-channel-email-scraper`: **$5.00–$6.00 / 1K emails** + `$0.05/search` (307 u/30d) | **60x cheaper** than `dataovercoffee`, **2.5–3x cheaper** than `lurkapi`; includes 15 latest RSS videos |

---

## 4. Verified Sample Output (`audit_pqc_readiness` — Live Node 24 TLS Probe)

Saved verbatim from our live run (`29 ms`, zero API key) in [`examples/outputs/audit_pqc_readiness.json`](examples/outputs/audit_pqc_readiness.json). See all **8 verified live sample outputs** in [`examples/outputs/`](examples/outputs/).
