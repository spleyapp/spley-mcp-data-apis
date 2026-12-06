# Spley Labs — Live Latency, Reliability & Cost-Per-1K Benchmarks

> **Empirically verified on `2026-12-06T01:55:33Z`** on Node.js `v24.21.0` (`darwin-arm64`) against live upstream endpoints and Apify Cloud.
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

All **18 / 18** live tool calls passed (**100.0% pass rate**) over an actual spawned `node index.mjs` MCP stdio process. Plus **12 / 12** adversarial policy & SSRF checks verified immediate rejection of Russia/Belarus locales/domains (`.ru`/`.by`/`ru-*`/`be`) and internal/SSRF hosts (`metadata.google.internal`, `.local`, `127.0.0.1.nip.io`). Zero API keys, zero proxies, zero headless browsers.

| MCP Tool | Live Test Cases (3 Diverse Inputs Each) | Pass Rate | p50 Latency | p95 Latency | Avg Payload |
|---|---|---:|---:|---:|---:|
| `get_youtube_transcript` | Rick Astley (music), 3Blue1Brown (lecture), Karpathy 1h LLM talk (1,704 segments / 144KB) | **3/3 (100%)** | **197 ms** | **234 ms** | 65,005 B |
| `get_youtube_channel_profile` | `@3blue1brown`, `@mkbhd`, `@Fireship` (stats + latest RSS videos) | **3/3 (100%)** | **350 ms** | **472 ms** | 1,781 B |
| `get_shopify_catalog` | `allbirds.com`, `brooklinen.com`, `taylorstitch.com` (10 products + apps + `/llms.txt`) | **3/3 (100%)** | **779 ms** | **1,109 ms** | 4,131 B |
| `get_app_store_reviews` | ChatGPT US (`6448311069`), Notion US (`appQuery` auto-resolve), Duolingo GB (`570060128`) | **3/3 (100%)** | **60 ms** | **243 ms** | 7,152 B |
| `get_remote_tech_jobs` | Greenhouse `anthropic` (`engineer`), Greenhouse `cloudflare` (`security`), Ashby `linear` | **3/3 (100%)** | **160 ms** | **288 ms** | 3,097 B |
| `get_sec_form_d_filings` | SEC EDGAR EFTS 7d all, 14d `AI`, 30d `Robotics` | **3/3 (100%)** | **542 ms** | **958 ms** | 1,825 B |

### Per-Case Highlights (Measured Live)
- **Andrej Karpathy 1-Hour "Intro to LLMs" (`zjkBMFhNj_g`)**: Extracted **1,704 caption segments (144,562 B)** with timestamped Markdown in **197 ms**.
- **Allbirds (`allbirds.com`)**: Extracted **10 live products** (9 in-stock, 3 discounted) + detected **`Yotpo`, `Shop Pay`** + verified **`/llms.txt: true`** in **442 ms**.
- **Notion (`appQuery: "Notion"`)**: Auto-resolved Apple App ID `1232780281` and extracted **15 latest reviews** with deterministic `bug`/`billing`/`churn`/`feature_request` tags in **36 ms**.
- **Anthropic Greenhouse (`anthropic`, keyword `engineer`)**: Queried **667 live roles**, word-boundary filtered **207 engineering matches** (zero `"trust"`/`"rust"` substring leaks) in **288 ms**.

---

## 2. Hosted Apify Cloud Batch APIs (`apify.com/spleylabs`) — Live Cloud Telemetry

For batch scale (100–10,000+ records), Google Play + multi-country coverage, automatic residential fallback, and scheduled n8n/MCP pipelines, every local tool maps to a Pay-Per-Event (PPE) Apify Actor.

| Hosted Actor | Availability | Verified Live Run ID | Items | Wall Time | Cloud Compute Cost | Published PPE Price |
|---|---|---|---:|---:|---:|---:|
| [`spleylabs/app-store-review-intel`](https://apify.com/spleylabs/app-store-review-intel) | **Live Public** | `ZsymR3QESld3hurBp` | 50 (iOS + Android) | 4.53 s | `$0.000173` | **$0.10 / 1K reviews** |
| [`spleylabs/shopify-catalog-intel`](https://apify.com/spleylabs/shopify-catalog-intel) | **Live Public** | `1s6MXfhEUHePFyp9l` | 25 products | 3.43 s | `$0.000133` | **$1.50 / 1K** ($0.90 Gold) |
| [`spleylabs/remote-tech-jobs-api`](https://apify.com/spleylabs/remote-tech-jobs-api) | **Live Public** | `LB8FRtgpHzM5ztWg6` | 25 ATS jobs | 3.38 s | `$0.000137` | **$2.00 / 1K** ($1.20 Gold) |
| [`spleylabs/youtube-transcript-scraper`](https://apify.com/spleylabs) | Wave-2 (2026-12-06 15:52 UTC) | `ng0CRQJiGlVagViUv` | 2 videos + RAG chunks | 8.44 s | `$0.000164` | **$2.00 / 1K videos** |
| [`spleylabs/youtube-channel-email-scraper`](https://apify.com/spleylabs) | Wave-2 (2026-12-06 15:52 UTC) | `E8Q2LabsEmezjbw3m` | 2 channels + RSS (`UCYO_jab_esuFRV4b17AJtAw` verified) | 3.08 s | `$0.000091` | **$2.00 / 1K channels** |

---

## 3. Cost-Per-1K Comparison vs. Live Apify Store Incumbents

Pricing below was queried live from `https://api.apify.com/v2/store` on **2026-12-06** (exact JSON preserved in [`bench/benchmark-results.json`](bench/benchmark-results.json)).

| Category | Spley Labs PPE Price | Top Apify Store Incumbents (Live Store API, 2026-12-06) | Savings / Differentiation |
|---|---:|---|---|
| **YouTube Transcripts & RAG** | **$2.00 / 1K videos** | `pintostudio/youtube-transcript-scraper`: **$10.00 / 1K** (`$0.01/item`, 2,619 u/30d)<br>`johnvc/YoutubeTranscripts`: **$2.75–$5.75 / 1K** (`$0.00275` processed + `$0.003` metadata, 8,115 u/30d) | **5x cheaper** than `pintostudio`; includes overlapping RAG chunks with `deepLinkUrl` + Markdown + SRT |
| **YouTube Channel & Emails** | **$2.00 / 1K channels** | `dataovercoffee/Youtube-Channel-Business-Email-Scraper`: **$120.00 / 1K** (`$0.12/item` + `$0.28` fresh surcharge, 303 u/30d)<br>`lurkapi/youtube-channel-email-scraper`: **$5.00–$6.00 / 1K emails** + `$0.05/search` (307 u/30d)<br>`khadinakbar/youtube-channel-email-extractor`: **$20–$140 / 1K** (`$0.02` result + `$0.12` unlock, 92 u/30d) | **60x cheaper** than `dataovercoffee`, **2.5–3x cheaper** than `lurkapi`; includes 15 latest RSS videos |
| **App Store & Google Play Reviews** | **$0.10 / 1K reviews** | `thewolves/appstore-reviews-scraper`: **$0.10 / 1K** (iOS only, 643 u/30d)<br>`automation-lab/apple-app-store-scraper`: **$1.15 / 1K** (iOS only, 273 u/30d) | Matches #1 lowest iOS price while unifying **both iOS + Android** + deterministic bug/billing/churn tags |
| **Shopify Store Products** | **$1.50 / 1K** ($0.90 Gold) | `automation-lab/shopify-scraper`: **$3.00 / 1K** + `$0.005` start<br>`autofacts/shopify`: **$1.00 / 1K** (`+$0.001` real-inventory / `$0.001` recommends, 187 u/30d) | Zero-proxy HTTP/2 + built-in installed app detection (Klaviyo, Yotpo, Recharge) + `/llms.txt` check |
| **Direct ATS Tech Jobs** | **$2.00 / 1K** ($1.20 Gold) | `fantastic-jobs/greenhouse-jobs-api`: **$2.00 / 1K** (Greenhouse only, 103 u/30d)<br>`jobo.world/greenhouse-jobs-scraper-api`: **$4.00 / 1K** (Greenhouse only, 32 u/30d) | **8 live sources** (Greenhouse + Ashby + Lever + RemoteOK + Remotive + WWR + Arbeitnow + HN) + USD salary normalization |

---

## 4. Verified Sample Output (`get_youtube_transcript` with RAG Chunks)

Saved verbatim from our live run (`234 ms`, zero API key) in [`examples/outputs/get_youtube_transcript.json`](examples/outputs/get_youtube_transcript.json):

```json
{
  "videoId": "dQw4w9WgXcQ",
  "title": "Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)",
  "channel": "Rick Astley",
  "durationSec": 213,
  "language": "en",
  "isAutoGenerated": false,
  "segmentCount": 61,
  "wordCount": 487,
  "ragChunks": [
    {
      "chunkIndex": 0,
      "startSec": 1.36,
      "endSec": 77.2,
      "deepLinkUrl": "https://youtu.be/dQw4w9WgXcQ?t=1",
      "wordCount": 141,
      "text": "[♪♪♪] ♪ We're no strangers to love ♪ ..."
    }
  ],
  "hostedBatchApi": "https://apify.com/spleylabs/youtube-transcript-scraper"
}
```

See all 6 verified live sample outputs in [`examples/outputs/`](examples/outputs/).
