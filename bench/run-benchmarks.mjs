#!/usr/bin/env node
/**
 * Reproducible Live Benchmark Suite for Spley Labs MCP Server & Apify Data APIs
 *
 * Measures:
 *   1. Real JSON-RPC 2.0 stdio MCP latency, payload size, and pass rate across
 *      27 diverse real-world queries (9 tools x 3 targets each, zero API keys).
 *   2. Live Apify Store competitor pricing snapshot via public Store API.
 *   3. Optional live Apify Cloud actor run benchmarks when APIFY_TOKEN is set
 *      and --include-cloud is passed (never logs or stores the token).
 *
 * Usage:
 *   node bench/run-benchmarks.mjs
 *   APIFY_TOKEN=... node bench/run-benchmarks.mjs --include-cloud
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const INCLUDE_CLOUD = process.argv.includes('--include-cloud');

function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

class StdioMcpClient {
  constructor(entryPath) {
    this.proc = spawn(process.execPath, [entryPath], { stdio: ['pipe', 'pipe', 'pipe'] });
    this.nextId = 1;
    this.pending = new Map();
    let buffer = '';
    this.proc.stdout.on('data', chunk => {
      buffer += chunk.toString();
      let nl;
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.id !== undefined && this.pending.has(msg.id)) {
            const { resolve } = this.pending.get(msg.id);
            this.pending.delete(msg.id);
            resolve(msg);
          }
        } catch {
          // ignore non-JSON lines
        }
      }
    });
  }

  request(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`MCP timeout for ${method}`));
      }, 20000);
      this.pending.set(id, {
        resolve: msg => {
          clearTimeout(timer);
          resolve(msg);
        },
      });
      this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  close() {
    this.proc.kill();
  }
}

const LOCAL_SUITE = [
  // 1. YouTube Transcript + RAG Chunks (3 diverse real videos)
  {
    tool: 'get_youtube_transcript',
    label: 'Rick Astley (music/captions)',
    args: { videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', includeRagChunks: true, chunkSizeWords: 150 },
    metric: d => d.segmentCount,
  },
  {
    tool: 'get_youtube_transcript',
    label: '3Blue1Brown Neural Networks (technical lecture)',
    args: { videoUrl: 'https://www.youtube.com/watch?v=aircAruvnKk', includeRagChunks: true, chunkSizeWords: 250 },
    metric: d => d.segmentCount,
  },
  {
    tool: 'get_youtube_transcript',
    label: 'Andrej Karpathy Intro to LLMs (1h talk)',
    args: { videoUrl: 'zjkBMFhNj_g', includeMarkdown: true },
    metric: d => d.segmentCount,
  },
  // 2. YouTube Channel Profile & RSS (3 diverse real creators)
  {
    tool: 'get_youtube_channel_profile',
    label: '@3blue1brown',
    args: { channel: '@3blue1brown', maxVideos: 5 },
    metric: d => d.latestVideosCount,
  },
  {
    tool: 'get_youtube_channel_profile',
    label: '@mkbhd',
    args: { channel: 'https://www.youtube.com/@mkbhd', maxVideos: 5 },
    metric: d => d.latestVideosCount,
  },
  {
    tool: 'get_youtube_channel_profile',
    label: '@Fireship',
    args: { channel: '@Fireship', maxVideos: 5 },
    metric: d => d.latestVideosCount,
  },
  // 3. Shopify Catalog + App Detection (3 live Shopify Plus brands)
  {
    tool: 'get_shopify_catalog',
    label: 'allbirds.com',
    args: { domain: 'allbirds.com', limit: 10, detectApps: true },
    metric: d => d.count,
  },
  {
    tool: 'get_shopify_catalog',
    label: 'brooklinen.com',
    args: { domain: 'brooklinen.com', limit: 10, detectApps: true },
    metric: d => d.count,
  },
  {
    tool: 'get_shopify_catalog',
    label: 'taylorstitch.com',
    args: { domain: 'taylorstitch.com', limit: 10, detectApps: true },
    metric: d => d.count,
  },
  // 4. iOS App Store Reviews + Issue Tagging (3 major apps, ID & appQuery)
  {
    tool: 'get_app_store_reviews',
    label: 'ChatGPT (ID 6448311069, US)',
    args: { appId: '6448311069', country: 'us', limit: 15 },
    metric: d => d.count,
  },
  {
    tool: 'get_app_store_reviews',
    label: 'Notion (auto-resolved appQuery, US)',
    args: { appQuery: 'Notion', country: 'us', limit: 15 },
    metric: d => d.count,
  },
  {
    tool: 'get_app_store_reviews',
    label: 'Duolingo (ID 570060128, GB)',
    args: { appId: '570060128', country: 'gb', limit: 15 },
    metric: d => d.count,
  },
  // 5. Direct ATS Remote Tech Jobs (Greenhouse + Ashby + word-boundary filter)
  {
    tool: 'get_remote_tech_jobs',
    label: 'Greenhouse: anthropic (keyword=engineer)',
    args: { ats: 'greenhouse', companySlug: 'anthropic', keyword: 'engineer', limit: 10 },
    metric: d => d.returnedCount,
  },
  {
    tool: 'get_remote_tech_jobs',
    label: 'Greenhouse: cloudflare (keyword=security)',
    args: { ats: 'greenhouse', companySlug: 'cloudflare', keyword: 'security', limit: 10 },
    metric: d => d.returnedCount,
  },
  {
    tool: 'get_remote_tech_jobs',
    label: 'Ashby: linear (all open roles)',
    args: { ats: 'ashby', companySlug: 'linear', limit: 10 },
    metric: d => d.returnedCount,
  },
  // 6. SEC EDGAR Form D Filings (official EFTS API)
  {
    tool: 'get_sec_form_d_filings',
    label: 'Last 7d all Form D',
    args: { lookbackDays: 7, limit: 10 },
    metric: d => d.returnedCount,
  },
  {
    tool: 'get_sec_form_d_filings',
    label: 'Last 14d keyword=AI',
    args: { lookbackDays: 14, keyword: 'AI', limit: 10 },
    metric: d => d.returnedCount,
  },
  {
    tool: 'get_sec_form_d_filings',
    label: 'Last 30d keyword=Robotics',
    args: { lookbackDays: 30, keyword: 'Robotics', limit: 10 },
    metric: d => d.returnedCount,
  },
  // 7. Post-Quantum Cryptography (PQC) TLS & DNSSEC Auditor (native Node 24 node:tls)
  {
    tool: 'audit_pqc_readiness',
    label: 'anthropic.com (X25519MLKEM768 + P-256)',
    args: { domain: 'anthropic.com', includeDnssec: true },
    metric: d => d.pqcReadinessScore,
  },
  {
    tool: 'audit_pqc_readiness',
    label: 'cloudflare.com (ML-KEM + DNSSEC Alg 13)',
    args: { domain: 'cloudflare.com', includeDnssec: true },
    metric: d => d.pqcReadinessScore,
  },
  {
    tool: 'audit_pqc_readiness',
    label: 'stripe.com (classical X25519 check)',
    args: { domain: 'stripe.com', includeDnssec: true },
    metric: d => d.pqcReadinessScore,
  },
  // 8. Live DESIGN.md Design-Token Extractor
  {
    tool: 'extract_design_md',
    label: 'stripe.com (CSS tokens -> DESIGN.md)',
    args: { url: 'https://stripe.com', maxStylesheets: 6 },
    metric: d => d.tokenCount,
  },
  {
    tool: 'extract_design_md',
    label: 'vercel.com (CSS tokens -> DESIGN.md)',
    args: { url: 'https://vercel.com', maxStylesheets: 6 },
    metric: d => d.tokenCount,
  },
  {
    tool: 'extract_design_md',
    label: 'resend.com (CSS tokens -> DESIGN.md)',
    args: { url: 'https://resend.com', maxStylesheets: 6 },
    metric: d => d.tokenCount,
  },
  // 9. GEO/AEO & Agentic Commerce Readiness Auditor (robots.txt AI bots + llms.txt + /.well-known + JSON-LD)
  {
    tool: 'audit_agentic_readiness',
    label: 'stripe.com (AI crawlers + llms.txt + JSON-LD)',
    args: { domain: 'stripe.com' },
    metric: d => d.agenticReadinessScore,
  },
  {
    tool: 'audit_agentic_readiness',
    label: 'anthropic.com (llms.txt + crawler policy)',
    args: { domain: 'anthropic.com' },
    metric: d => d.agenticReadinessScore,
  },
  {
    tool: 'audit_agentic_readiness',
    label: 'allbirds.com (Shopify UCP + JSON-LD)',
    args: { domain: 'allbirds.com' },
    metric: d => d.agenticReadinessScore,
  },
];

async function runLocalBenchmarks() {
  const client = new StdioMcpClient(path.join(ROOT, 'index.mjs'));
  const initT0 = Date.now();
  const initResp = await client.request('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'spley-bench', version: '1.4.0' },
  });
  const initMs = Date.now() - initT0;
  const toolsResp = await client.request('tools/list', {});
  const toolCount = toolsResp.result?.tools?.length || 0;

  const runs = [];
  const sampleOutputs = {};

  for (const tc of LOCAL_SUITE) {
    if (tc.tool === 'get_shopify_catalog') {
      await new Promise(r => setTimeout(r, 1200));
    }
    const t0 = Date.now();
    try {
      const resp = await client.request('tools/call', { name: tc.tool, arguments: tc.args });
      const latencyMs = Date.now() - t0;
      const isError = Boolean(resp.result?.isError || resp.error);
      const rawText = resp.result?.content?.[0]?.text || '';
      const payloadBytes = Buffer.byteLength(rawText, 'utf8');
      let parsed = null;
      let count = 0;
      if (!isError) {
        parsed = JSON.parse(rawText);
        count = Number(tc.metric(parsed) || 0);
        if (!sampleOutputs[tc.tool] && count > 0) {
          sampleOutputs[tc.tool] = { input: tc.args, latencyMs, sampleOutput: trimSample(parsed) };
        }
      }
      const ok = !isError && count > 0;
      runs.push({ tool: tc.tool, label: tc.label, ok, latencyMs, payloadBytes, count, error: isError ? rawText : null });
      console.log(`${ok ? 'PASS' : 'FAIL'} [${tc.tool}] ${tc.label} — ${latencyMs}ms, count=${count}, ${payloadBytes}B`);
    } catch (err) {
      const latencyMs = Date.now() - t0;
      runs.push({ tool: tc.tool, label: tc.label, ok: false, latencyMs, payloadBytes: 0, count: 0, error: err.message });
      console.log(`FAIL [${tc.tool}] ${tc.label} — ${latencyMs}ms: ${err.message}`);
    }
  }

  client.close();

  const byTool = {};
  for (const r of runs) {
    if (!byTool[r.tool]) byTool[r.tool] = [];
    byTool[r.tool].push(r);
  }
  const summary = Object.entries(byTool).map(([tool, list]) => {
    const okList = list.filter(x => x.ok);
    const lats = okList.map(x => x.latencyMs);
    return {
      tool,
      passed: okList.length,
      total: list.length,
      passRatePct: Number(((okList.length / list.length) * 100).toFixed(1)),
      p50Ms: percentile(lats, 50),
      p95Ms: percentile(lats, 95),
      avgPayloadBytes: okList.length ? Math.round(okList.reduce((a, b) => a + b.payloadBytes, 0) / okList.length) : 0,
    };
  });

  return {
    protocolVersion: initResp.result?.protocolVersion,
    serverVersion: initResp.result?.serverInfo?.version,
    initLatencyMs: initMs,
    toolCount,
    totalPassed: runs.filter(r => r.ok).length,
    totalCases: runs.length,
    summary,
    runs,
    sampleOutputs,
  };
}

function trimSample(obj) {
  const clone = structuredClone(obj);
  if (typeof clone.fullText === 'string' && clone.fullText.length > 360) {
    clone.fullText = clone.fullText.slice(0, 360) + '... [truncated for sample]';
  }
  if (typeof clone.designMd === 'string' && clone.designMd.length > 500) {
    clone.designMd = clone.designMd.slice(0, 500) + '\n... [truncated for sample]';
  }
  for (const k of ['ragChunks', 'latestVideos', 'products', 'reviews', 'jobs', 'filings', 'topColors', 'topFonts', 'semanticCssVars']) {
    if (Array.isArray(clone[k]) && clone[k].length > 2) {
      clone[k] = clone[k].slice(0, 2);
    }
  }
  return clone;
}

async function fetchStoreComparison() {
  const queries = [
    { category: 'YouTube Transcripts', query: 'youtube transcript', spleySlug: 'youtube-transcript-scraper', spleyPricePer1k: 1.0 },
    { category: 'YouTube Channel Emails', query: 'youtube channel email', spleySlug: 'youtube-channel-email-scraper', spleyPricePer1k: 2.0 },
    { category: 'App Store & Play Reviews', query: 'app store reviews', spleySlug: 'app-store-review-intel', spleyPricePer1k: 0.1 },
    { category: 'Shopify Store Products', query: 'shopify scraper', spleySlug: 'shopify-catalog-intel', spleyPricePer1k: 0.8 },
    { category: 'Direct ATS Tech Jobs', query: 'greenhouse jobs', spleySlug: 'remote-tech-jobs-api', spleyPricePer1k: 2.0 },
  ];
  const out = [];
  for (const q of queries) {
    const r = await fetch(`https://api.apify.com/v2/store?search=${encodeURIComponent(q.query)}&limit=5`);
    const j = await r.json();
    const incumbents = (j.data?.items || []).slice(0, 3).map(a => {
      const p = a.currentPricingInfo || {};
      const events = p.pricingPerEvent?.actorChargeEvents || {};
      const eventSummary = Object.entries(events).map(([k, v]) => ({
        event: k,
        usd: v.eventPriceUsd ?? v.eventTieredPricingUsd?.FREE?.tieredEventPriceUsd ?? null,
      }));
      return {
        actor: `${a.username}/${a.name}`,
        title: a.title,
        users30d: a.stats?.totalUsers30Days ?? null,
        pricingModel: p.pricingModel || 'FREE',
        events: eventSummary,
      };
    });
    out.push({ ...q, incumbents });
  }
  return out;
}

async function runCloudBenchmarks(token) {
  const targets = [
    {
      actor: 'spleylabs~app-store-review-intel',
      public: true,
      pricePer1kUsd: 0.1,
      input: { store: 'both', appQuery: 'Spotify', appleAppId: '', googleAppId: '', countries: ['us'], maxReviewsPerStore: 25, generateIntelligenceReport: true },
    },
    {
      actor: 'spleylabs~shopify-catalog-intel',
      public: true,
      pricePer1kUsd: 0.8,
      input: { storeUrls: ['https://www.brooklinen.com'], maxProductsPerStore: 25, detectStoreIntelligence: true },
    },
    {
      actor: 'spleylabs~remote-tech-jobs-api',
      public: true,
      pricePer1kUsd: 2.0,
      input: { sources: ['greenhouse', 'ashby'], greenhouseBoards: ['anthropic', 'stripe'], ashbyBoards: ['linear'], keywords: ['engineer'], maxJobs: 25 },
    },
    {
      actor: 'spleylabs~youtube-transcript-scraper',
      public: false,
      pricePer1kUsd: 1.0,
      input: { videoUrls: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=aircAruvnKk'], languages: ['en'], includeRagChunks: true, includeMarkdown: true, includeSegments: false },
    },
    {
      actor: 'spleylabs~youtube-channel-email-scraper',
      public: false,
      pricePer1kUsd: 2.0,
      input: { channels: ['https://www.youtube.com/@3blue1brown', 'https://www.youtube.com/@mkbhd'], includeLatestVideos: true },
    },
  ];

  const results = [];
  for (const t of targets) {
    const t0 = Date.now();
    const res = await fetch(`https://api.apify.com/v2/acts/${t.actor}/runs?waitForFinish=120`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(t.input),
    });
    const runJson = await res.json();
    const run = runJson.data || {};
    const wallMs = Date.now() - t0;
    let items = [];
    if (run.defaultDatasetId) {
      const ds = await fetch(`https://api.apify.com/v2/datasets/${run.defaultDatasetId}/items?limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (ds.ok) items = await ds.json();
    }
    const row = {
      actor: t.actor.replace('~', '/'),
      publicNow: t.public,
      runId: run.id || null,
      status: run.status || 'UNKNOWN',
      wallMs,
      computeDurationMs: run.stats?.runTimeSecs ? Math.round(run.stats.runTimeSecs * 1000) : wallMs,
      itemsReturned: Array.isArray(items) ? items.length : 0,
      usageTotalUsd: run.usageTotalUsd ?? null,
      publishedPricePer1kUsd: t.pricePer1kUsd,
      sampleItem: Array.isArray(items) && items[0] ? trimSample(items[0]) : null,
    };
    results.push(row);
    console.log(
      `CLOUD [${row.actor}] status=${row.status} runId=${row.runId} items=${row.itemsReturned} wall=${row.wallMs}ms computeUsd=$${row.usageTotalUsd}`
    );
  }
  return results;
}

const timestampUtc = new Date().toISOString();
console.log(`Running Spley Labs Live MCP Benchmark Suite at ${timestampUtc}...`);
const local = await runLocalBenchmarks();
console.log('\nFetching live Apify Store incumbent pricing snapshot...');
const storeComparison = await fetchStoreComparison();

let cloud = null;
if (INCLUDE_CLOUD) {
  const token = process.env.APIFY_TOKEN?.trim();
  if (!token) throw new Error('--include-cloud requires APIFY_TOKEN environment variable');
  console.log('\nRunning live Apify Cloud actor benchmarks...');
  cloud = await runCloudBenchmarks(token);
}

const report = {
  timestampUtc,
  nodeVersion: process.version,
  platform: `${process.platform}-${process.arch}`,
  local,
  storeComparison,
  cloud,
};

fs.mkdirSync(path.join(ROOT, 'examples', 'outputs'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'bench', 'benchmark-results.json'), JSON.stringify(report, null, 2) + '\n');
for (const [tool, data] of Object.entries(local.sampleOutputs)) {
  fs.writeFileSync(path.join(ROOT, 'examples', 'outputs', `${tool}.json`), JSON.stringify(data, null, 2) + '\n');
}
console.log(`\nSaved bench/benchmark-results.json and ${Object.keys(local.sampleOutputs).length} verified JSON outputs in examples/outputs/.`);
if (local.totalPassed < local.totalCases) {
  process.exit(1);
}
