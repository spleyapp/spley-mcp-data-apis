#!/usr/bin/env node
/**
 * Spley Labs — Zero-Dependency Local MCP Server & CLI (JSON-RPC 2.0 over stdio)
 *
 * 9 zero-proxy, zero-API-key, zero-npm-dependency data & audit tools:
 *   1. get_youtube_transcript      — Full transcript, timestamped Markdown & RAG chunks with deep links
 *   2. get_youtube_channel_profile — Channel stats, public emails, social links & latest 15 RSS videos
 *   3. get_shopify_catalog         — Live Shopify products, variants, discounts, stock, installed apps & llms.txt
 *   4. get_app_store_reviews       — iOS App Store reviews with deterministic bug/billing/churn/feature tagging
 *   5. get_remote_tech_jobs        — Live direct ATS jobs from Greenhouse & Ashby boards (zero ghost jobs)
 *   6. get_sec_form_d_filings      — Recent U.S. SEC EDGAR Form D & D/A startup fundraising filings
 *   7. audit_pqc_readiness         — Live TLS Post-Quantum KEX (X25519MLKEM768), leaf P-256 & DoH DNSSEC Alg 13
 *   8. extract_design_md           — Live CSS color, typography, radius & semantic CSS vars -> drop-in DESIGN.md
 *   9. audit_agentic_readiness     — Live GEO/AEO AI crawler matrix (robots.txt), llms.txt, x402/A2A/UCP & JSON-LD
 *
 * Run via MCP (stdio):
 *   npx -y github:spleyapp/spley-mcp-data-apis
 *
 * Run single tool from CLI:
 *   npx -y github:spleyapp/spley-mcp-data-apis --tool get_shopify_catalog --args '{"domain":"allbirds.com","limit":5}'
 *   npx -y github:spleyapp/spley-mcp-data-apis --smoke-test
 *
 * Hosted batch scale (100–10,000+ records, multi-country, Play Store, residential fallback):
 *   https://apify.com/spleylabs
 */
import dns from 'node:dns/promises';
import readline from 'node:readline';
import tls from 'node:tls';

const SERVER_INFO = { name: 'spley-mcp-data-apis', version: '1.4.1' };
const SUPPORTED_PROTOCOLS = new Set(['2025-03-26', '2024-11-05']);
const DEFAULT_PROTOCOL = '2024-11-05';
const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SEC_UA = 'SpleyLabs contact@spley.app';
const YT_CONSENT_COOKIE = 'CONSENT=YES+cb.20240101-01-p0.en+FX+999';

const BLOCKED_COUNTRY_RE = /^(ru|by)$/i;
const BLOCKED_LOCALE_RE = /^(ru|by|be)(?:$|[-_])|[-_](ru|by)$/i;
const BLOCKED_TLD_RE = /\.(ru|by|su|xn--p1ai|xn--90ais)$/i;
const SSRF_HOST_RE = /(?:^|\.)(?:localhost|local|internal|lan|home|arpa|nip\.io|xip\.io|sslip\.io|localtest\.me)$/i;
const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IP_EMBEDDED_RE = /(?:^|[^0-9])(?:127|10|169\.254|192\.168|172\.(?:1[6-9]|2\d|3[01])|0)(?:\.\d{1,3}){2,3}/;

function isPrivateOrReservedIp(rawIp) {
  const ip = String(rawIp || '').trim().toLowerCase().replace(/^::ffff:/, '');
  if (!ip) return true;
  if (IPV4_RE.test(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (ip === '::' || ip === '::1') return true;
  if (/^(?:fc|fd|fe[89ab]|ff)/i.test(ip)) return true;
  return false;
}

async function assertSafeResolvedHost(rawHost) {
  const host = assertSafePublicHost(rawHost);
  let records;
  try {
    records = await dns.lookup(host, { all: true });
  } catch {
    throw new Error(`DNS lookup failed for host: ${host}`);
  }
  if (!Array.isArray(records) || !records.length) {
    throw new Error(`No DNS records resolved for host: ${host}`);
  }
  for (const r of records) {
    if (isPrivateOrReservedIp(r.address)) {
      throw new Error(`Blocked SSRF target (${host} resolves to non-public IP)`);
    }
  }
  return host;
}

function assertCompliantCountry(value) {
  const s = String(value || '').trim().toLowerCase();
  if (!s) return;
  if (BLOCKED_COUNTRY_RE.test(s) || /\b(russia|belarus)\b/i.test(s)) {
    throw new Error('Blocked country: Russia/Belarus jurisdictions are unsupported');
  }
}

function assertCompliantLocale(value, label = 'locale') {
  const s = String(value || '').trim().toLowerCase();
  if (!s) return;
  if (BLOCKED_LOCALE_RE.test(s) || /\b(russia|belarus)\b/i.test(s)) {
    throw new Error(`Blocked ${label}: Russia/Belarus jurisdictions and locales are unsupported`);
  }
}

function assertSafePublicHost(rawHost) {
  const host = String(rawHost || '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (!host || host.includes('/') || host.includes('@') || host.includes(':')) {
    throw new Error(`Invalid hostname: ${rawHost}`);
  }
  if (BLOCKED_TLD_RE.test(host)) {
    throw new Error(`Blocked domain (${host}): Russia/Belarus domains are unsupported`);
  }
  if (SSRF_HOST_RE.test(host) || IPV4_RE.test(host) || IP_EMBEDDED_RE.test(host) || !host.includes('.')) {
    throw new Error(`Blocked non-public or internal host: ${host}`);
  }
  return host;
}

function assertSafeUrlInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return;
  if (/(?:apps\.apple\.com|play\.google\.com|youtube\.com)\/(?:ru|by)(?:\/|$)/i.test(s)) {
    throw new Error('Blocked URL: Russia/Belarus storefront URLs are unsupported');
  }
  if (/^https?:\/\//i.test(s)) {
    let parsed;
    try {
      parsed = new URL(s);
    } catch {
      throw new Error(`Invalid URL: ${s}`);
    }
    assertSafePublicHost(parsed.hostname);
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function extractVideoId(input) {
  const s = String(input || '').trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  for (const re of [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/,
  ]) {
    const m = s.match(re);
    if (m) return m[1];
  }
  return null;
}

function decodeHtml(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => {
      const cp = parseInt(h, 16);
      return cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, d) => {
      const cp = parseInt(d, 10);
      return cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function formatMmSs(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function buildRagChunks(videoId, segments, chunkSizeWords = 200, overlapWords = 30) {
  const target = Math.min(Math.max(Number(chunkSizeWords) || 200, 50), 1500);
  const overlap = Math.min(Math.max(Number(overlapWords) || 30, 0), Math.floor(target / 2));
  const chunks = [];
  let buf = [];
  let wordCount = 0;

  const flush = () => {
    if (!buf.length) return;
    const startSec = buf[0].startSec;
    const last = buf[buf.length - 1];
    const endSec = Number((last.startSec + (last.durationSec || 0)).toFixed(2));
    const text = buf.map(s => s.text).join(' ');
    chunks.push({
      chunkIndex: chunks.length,
      startSec,
      endSec,
      deepLinkUrl: `https://youtu.be/${videoId}?t=${Math.floor(startSec)}`,
      wordCount: text.split(/\s+/).filter(Boolean).length,
      text,
    });
  };

  for (const seg of segments) {
    const segWords = seg.text.split(/\s+/).filter(Boolean).length;
    if (wordCount + segWords > target && buf.length > 0) {
      flush();
      const carried = [];
      let carriedWords = 0;
      for (let i = buf.length - 1; i >= 0 && carriedWords < overlap; i--) {
        carried.unshift(buf[i]);
        carriedWords += buf[i].text.split(/\s+/).filter(Boolean).length;
      }
      buf = carried;
      wordCount = carriedWords;
    }
    buf.push(seg);
    wordCount += segWords;
  }
  flush();
  return chunks;
}

function parseCaptionXml(xml) {
  const segments = [];
  for (const m of xml.matchAll(/<text\s+start="([^"]+)"(?:\s+dur="([^"]+)")?[^>]*>([\s\S]*?)<\/text>/g)) {
    const text = decodeHtml(m[3].replace(/<[^>]+>/g, ''));
    if (text) {
      segments.push({
        startSec: Number(parseFloat(m[1]).toFixed(2)),
        durationSec: m[2] ? Number(parseFloat(m[2]).toFixed(2)) : 0,
        text,
      });
    }
  }
  if (segments.length > 0) return segments;
  for (const m of xml.matchAll(/<p\s+t="(\d+)"(?:\s+d="(\d+)")?[^>]*>([\s\S]*?)<\/p>/g)) {
    const text = decodeHtml(m[3].replace(/<[^>]+>/g, ''));
    if (text) {
      segments.push({
        startSec: Number((parseInt(m[1], 10) / 1000).toFixed(2)),
        durationSec: m[2] ? Number((parseInt(m[2], 10) / 1000).toFixed(2)) : 0,
        text,
      });
    }
  }
  return segments;
}

async function fetchYoutubePlayer(videoId) {
  const clients = [
    {
      ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)',
      context: { client: { clientName: 'IOS', clientVersion: '20.10.4', deviceModel: 'iPhone16,2', hl: 'en', gl: 'US' } },
    },
    {
      ua: 'com.google.android.youtube/20.10.38 (Linux; U; Android 14) gzip',
      context: { client: { clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 34, hl: 'en', gl: 'US' } },
    },
  ];
  let lastData = null;
  for (const c of clients) {
    const res = await fetchWithTimeout('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': c.ua },
      body: JSON.stringify({ videoId, context: c.context }),
    });
    if (!res.ok) continue;
    const data = await res.json();
    lastData = data;
    const tracks = data.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    if (tracks.length > 0) return data;
  }
  return lastData || {};
}

async function getYoutubeTranscript({
  videoUrl,
  language = 'en',
  includeRagChunks = false,
  chunkSizeWords = 200,
  includeMarkdown = false,
}) {
  assertCompliantLocale(language, 'language');
  assertSafeUrlInput(videoUrl);
  const videoId = extractVideoId(videoUrl);
  if (!videoId) throw new Error('Invalid YouTube URL or 11-char video ID');
  const data = await fetchYoutubePlayer(videoId);
  const vd = data.videoDetails || {};
  const tracks = data.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
  const chosen =
    tracks.find(t => t.languageCode === language && t.kind !== 'asr') ||
    tracks.find(t => t.languageCode?.startsWith(language) && t.kind !== 'asr') ||
    tracks.find(t => t.languageCode === language) ||
    tracks.find(t => t.languageCode?.startsWith(language)) ||
    tracks[0];

  let segments = [];
  if (chosen?.baseUrl) {
    const xml = await fetchWithTimeout(chosen.baseUrl).then(r => r.text());
    segments = parseCaptionXml(xml);
  }
  const fullText = segments.map(s => s.text).join(' ');
  const out = {
    videoId,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    title: vd.title || null,
    channel: vd.author || null,
    channelId: vd.channelId || null,
    durationSec: vd.lengthSeconds ? Number(vd.lengthSeconds) : null,
    views: vd.viewCount ? Number(vd.viewCount) : null,
    language: chosen?.languageCode || null,
    isAutoGenerated: chosen?.kind === 'asr',
    availableLanguages: tracks.map(t => t.languageCode),
    segmentCount: segments.length,
    wordCount: fullText ? fullText.split(/\s+/).length : 0,
    fullText,
    hostedBatchApi: 'https://apify.com/spleylabs/youtube-transcript-scraper',
  };
  if (includeRagChunks && segments.length > 0) {
    out.ragChunks = buildRagChunks(videoId, segments, chunkSizeWords, 30);
  }
  if (includeMarkdown && segments.length > 0) {
    out.markdown = segments.map(s => `[${formatMmSs(s.startSec)}] ${s.text}`).join('\n');
  }
  return out;
}

async function getYoutubeChannelProfile({ channel, includeLatestVideos = true, maxVideos = 10 }) {
  const raw = String(channel || '').trim();
  if (!raw) throw new Error('Provide a YouTube @handle, channel URL, or UC... channel ID');
  assertSafeUrlInput(raw);

  let url;
  if (/^UC[a-zA-Z0-9_-]{22}$/.test(raw)) {
    url = `https://www.youtube.com/channel/${raw}`;
  } else if (/^https?:\/\//i.test(raw)) {
    const parsed = new URL(raw);
    if (!/(^|\.)youtube\.com$/i.test(parsed.hostname)) {
      throw new Error('Channel URL must be a youtube.com URL');
    }
    url = raw;
  } else {
    const handle = raw.startsWith('@') ? raw : `@${raw}`;
    url = `https://www.youtube.com/${handle}`;
  }

  const res = await fetchWithTimeout(url, {
    headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9', Cookie: YT_CONSENT_COOKIE },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching YouTube channel ${url}`);
  const html = await res.text();

  const channelId =
    html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/)?.[1] ||
    html.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/)?.[1] ||
    html.match(/"browseId":"(UC[a-zA-Z0-9_-]{22})"/)?.[1] ||
    null;
  const title = decodeHtml(html.match(/<meta property="og:title" content="([^"]+)"/)?.[1] || '');
  const description = decodeHtml(html.match(/<meta property="og:description" content="([^"]+)"/)?.[1] || '');
  const canonicalUrl = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || url;
  const subscribersText =
    html.match(/"subscriberCountText":\{"simpleText":"([^"]+)"\}/)?.[1] ||
    html.match(/([0-9.,]+[KMB]?\s+subscribers)/i)?.[1] ||
    null;

  const fullDescMatch = html.match(/"description":\{"simpleText":"((?:[^"\\]|\\.)*)"\}/)?.[1];
  let fullDesc = description;
  if (fullDescMatch) {
    try {
      fullDesc = JSON.parse(`"${fullDescMatch}"`);
    } catch {
      fullDesc = description;
    }
  }
  const emailCandidates = [...new Set((fullDesc.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []))].filter(
    e => !/(example\.com|youtube\.com|google\.com|sentry\.io)$/i.test(e) && !BLOCKED_TLD_RE.test(e)
  );
  const socialLinks = [...new Set((fullDesc.match(/https?:\/\/(?:www\.)?(?:x\.com|twitter\.com|instagram\.com|linkedin\.com|github\.com|tiktok\.com|discord\.gg)\/[^\s"'<>)]+/gi) || []))]
    .filter(u => !/\.(ru|by|su)(?:\/|$)/i.test(u))
    .slice(0, 10);

  let latestVideos = [];
  if (includeLatestVideos && channelId) {
    const rssRes = await fetchWithTimeout(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
    if (rssRes.ok) {
      const rss = await rssRes.text();
      const cap = Math.min(Math.max(Number(maxVideos) || 10, 1), 15);
      for (const m of rss.matchAll(/<entry>[\s\S]*?<yt:videoId>([^<]+)<\/yt:videoId>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<published>([^<]+)<\/published>[\s\S]*?<\/entry>/g)) {
        if (latestVideos.length >= cap) break;
        latestVideos.push({
          videoId: m[1],
          title: decodeHtml(m[2]),
          publishedAt: m[3],
          url: `https://www.youtube.com/watch?v=${m[1]}`,
        });
      }
    }
  }

  return {
    channelId,
    title: title || null,
    url: canonicalUrl,
    subscribersText,
    description: fullDesc.slice(0, 1200),
    publicEmails: emailCandidates,
    socialLinks,
    latestVideosCount: latestVideos.length,
    latestVideos,
    hostedBatchApi: 'https://apify.com/spleylabs/youtube-channel-email-scraper',
  };
}

async function getShopifyCatalog({ domain, limit = 15, detectApps = true }) {
  const clean = await assertSafeResolvedHost(
    String(domain || '').replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim().toLowerCase()
  );
  const max = Math.min(Math.max(Number(limit) || 15, 1), 50);

  const hosts = clean.startsWith('www.') ? [clean, clean.slice(4)] : [clean, `www.${clean}`];
  let r = null;
  let activeHost = clean;
  for (const host of hosts) {
    const res = await fetchSafeTextResponse(`https://${host}/products.json?limit=${max}`, {
      timeoutMs: 12000,
      maxBytes: 2 * 1024 * 1024,
      maxHops: 3,
      accept: 'application/json',
    });
    r = res;
    activeHost = host;
    if (res.ok) break;
    if (res.status === 429) break;
  }
  if (!r || !r.ok) {
    if (r?.status === 429) {
      throw new Error(
        `HTTP 429 rate-limited by ${clean} — wait briefly or use hosted multi-IP batch API: https://apify.com/spleylabs/shopify-catalog-intel`
      );
    }
    throw new Error(`HTTP ${r?.status || 'ERR'} fetching products.json from ${clean}`);
  }
  const j = JSON.parse(r.text);
  const products = (j.products || []).map(p => {
    const v0 = p.variants?.[0] || {};
    const price = v0.price ? Number(v0.price) : null;
    const compareAt = v0.compare_at_price ? Number(v0.compare_at_price) : null;
    const discountPct =
      price && compareAt && compareAt > price ? Number((((compareAt - price) / compareAt) * 100).toFixed(1)) : 0;
    return {
      id: p.id,
      title: p.title,
      vendor: p.vendor,
      productType: p.product_type,
      price,
      compareAtPrice: compareAt,
      discountPct,
      variantCount: p.variants?.length || 0,
      available: p.variants?.some(v => v.available) ?? null,
      url: `https://${activeHost}/products/${p.handle}`,
    };
  });

  const out = {
    domain: activeHost,
    count: products.length,
    inStockCount: products.filter(p => p.available).length,
    discountedCount: products.filter(p => p.discountPct > 0).length,
    products,
    hostedBatchApi: 'https://apify.com/spleylabs/shopify-catalog-intel',
  };

  if (detectApps) {
    try {
      const [homeRes, llmsRes] = await Promise.all([
        fetchSafeTextResponse(`https://${activeHost}/`, { timeoutMs: 8000, maxBytes: 512 * 1024, maxHops: 3 }).catch(() => null),
        fetchSafeTextResponse(`https://${activeHost}/llms.txt`, { timeoutMs: 5000, maxBytes: 64 * 1024, maxHops: 3 }).catch(() => null),
      ]);
      const html = homeRes?.ok ? homeRes.text : '';
      const appSignatures = [
        ['Klaviyo', /klaviyo/i],
        ['Yotpo', /yotpo/i],
        ['Judge.me', /judge\.me|jdgm/i],
        ['Loox', /loox\.io/i],
        ['Recharge', /rechargepayments|rechargecdn/i],
        ['Gorgias', /gorgias/i],
        ['Rebuy', /rebuyengine/i],
        ['Shop Pay', /shop\.app|shop-pay/i],
        ['Meta Pixel', /fbevents\.js|fbq\(/i],
        ['Google Analytics 4', /googletagmanager\.com\/gtag/i],
      ];
      const detectedApps = appSignatures.filter(([, re]) => re.test(html)).map(([name]) => name);
      const llmsText = llmsRes?.ok ? llmsRes.text : '';
      const hasLlmsTxt = Boolean(llmsRes?.ok && !/<html/i.test(llmsText.slice(0, 200)) && llmsText.trim().length > 20);
      out.storeIntelligence = { detectedApps, hasLlmsTxt };
    } catch {
      out.storeIntelligence = { detectedApps: [], hasLlmsTxt: false };
    }
  }
  return out;
}

const REVIEW_TAG_RULES = [
  ['bug', /\b(crash|crashing|freeze|freezing|frozen|bug|glitch|broken|error|stuck|blank screen|won't load|not loading|slow|lag)\b/i],
  ['billing', /\b(charge|charged|billing|refund|subscription|cancel|cancelled|canceled|scam|money|paywall|price|expensive|overcharged)\b/i],
  ['churn', /\b(uninstall|uninstalled|deleting|deleted|switching to|switched to|goodbye|worst app|waste of|unusable|moving to)\b/i],
  ['feature_request', /\b(please add|wish it had|would love|feature request|needs a|should have|missing|dark mode|export)\b/i],
];

async function getAppStoreReviews({ appId, appQuery, country = 'us', limit = 20 }) {
  assertCompliantCountry(country);
  assertSafeUrlInput(appId);
  const cc = String(country || 'us').toLowerCase().replace(/[^a-z]/g, '').slice(0, 2) || 'us';
  assertCompliantCountry(cc);
  let id = String(appId || '').replace(/[^0-9]/g, '');
  let resolvedAppName = null;
  if (!id && appQuery) {
    const sr = await fetchWithTimeout(
      `https://itunes.apple.com/search?term=${encodeURIComponent(String(appQuery).trim())}&country=${cc}&entity=software&limit=1`
    );
    if (sr.ok) {
      const sj = await sr.json();
      const first = sj.results?.[0];
      if (first?.trackId) {
        id = String(first.trackId);
        resolvedAppName = first.trackName || null;
      }
    }
  }
  if (!id) throw new Error('Provide numeric iOS App Store ID (e.g. 6448311069) or appQuery (e.g. "Notion")');
  const r = await fetchWithTimeout(`https://itunes.apple.com/${cc}/rss/customerreviews/id=${id}/sortBy=mostRecent/json`);
  if (!r.ok) throw new Error(`App Store RSS HTTP ${r.status}`);
  const j = await r.json();
  const rawEntries = Array.isArray(j.feed?.entry) ? j.feed.entry : [];
  const cap = Math.min(Math.max(Number(limit) || 20, 1), 50);

  const tagCounts = { bug: 0, billing: 0, churn: 0, feature_request: 0 };
  const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const reviews = rawEntries
    .filter(e => e['im:rating']?.label)
    .slice(0, cap)
    .map(e => {
      const rating = Number(e['im:rating']?.label);
      const title = e.title?.label || '';
      const content = e.content?.label || '';
      const combined = `${title} ${content}`;
      const tags = REVIEW_TAG_RULES.filter(([, re]) => re.test(combined)).map(([tag]) => tag);
      for (const t of tags) tagCounts[t]++;
      if (rating >= 1 && rating <= 5) ratingCounts[rating]++;
      return {
        author: e.author?.name?.label || null,
        rating,
        version: e['im:version']?.label || null,
        title,
        content,
        tags,
        updated: e.updated?.label || null,
      };
    });

  const avgRating = reviews.length
    ? Number((reviews.reduce((a, b) => a + b.rating, 0) / reviews.length).toFixed(2))
    : null;

  return {
    appId: id,
    ...(resolvedAppName ? { resolvedAppName } : {}),
    country: cc,
    count: reviews.length,
    averageRating: avgRating,
    ratingBreakdown: ratingCounts,
    issueTagCounts: tagCounts,
    reviews,
    hostedBatchApi: 'https://apify.com/spleylabs/app-store-review-intel',
  };
}

async function getRemoteTechJobs({
  ats = 'greenhouse',
  companySlug = 'anthropic',
  keyword = '',
  limit = 15,
}) {
  assertCompliantLocale(keyword, 'keyword');
  const provider = String(ats || 'greenhouse').toLowerCase().trim();
  const slug = String(companySlug || 'anthropic').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (!slug) throw new Error('Provide a companySlug (e.g. anthropic, stripe, cloudflare, linear)');
  if (/^(yandex|vk|sber|tinkoff|ozon|wildberries|kaspersky|avito|mts|megafon)$/i.test(slug)) {
    throw new Error('Blocked companySlug: Russia/Belarus entities are unsupported');
  }
  const kw = String(keyword || '').trim().toLowerCase();
  const cap = Math.min(Math.max(Number(limit) || 15, 1), 50);

  let jobs = [];
  let totalBoardJobs = 0;

  if (provider === 'greenhouse') {
    const r = await fetchWithTimeout(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`);
    if (!r.ok) throw new Error(`Greenhouse HTTP ${r.status} for board "${slug}"`);
    const j = await r.json();
    const list = j.jobs || [];
    totalBoardJobs = list.length;
    jobs = list.map(x => ({
      id: String(x.id),
      title: x.title,
      location: x.location?.name || null,
      updatedAt: x.updated_at || null,
      url: x.absolute_url,
    }));
  } else if (provider === 'ashby') {
    const r = await fetchWithTimeout(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
    if (!r.ok) throw new Error(`Ashby HTTP ${r.status} for board "${slug}"`);
    const j = await r.json();
    const list = j.jobs || [];
    totalBoardJobs = list.length;
    jobs = list.map(x => ({
      id: x.id,
      title: x.title,
      location: x.location || null,
      isRemote: Boolean(x.isRemote),
      department: x.department || null,
      publishedAt: x.publishedAt || null,
      url: x.jobUrl,
    }));
  } else {
    throw new Error('Supported ats values: "greenhouse" or "ashby"');
  }

  if (kw) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
    jobs = jobs.filter(j => re.test(`${j.title} ${j.location || ''} ${j.department || ''}`));
  }

  return {
    ats: provider,
    companySlug: slug,
    keyword: kw || null,
    totalBoardJobs,
    matchedCount: jobs.length,
    returnedCount: Math.min(jobs.length, cap),
    jobs: jobs.slice(0, cap),
    hostedBatchApi: 'https://apify.com/spleylabs/remote-tech-jobs-api',
  };
}

async function getSecFormDFilings({ lookbackDays = 7, keyword = '', limit = 15 }) {
  assertCompliantLocale(keyword, 'keyword');
  const days = Math.min(Math.max(Number(lookbackDays) || 7, 1), 30);
  const cap = Math.min(Math.max(Number(limit) || 15, 1), 50);
  const end = new Date();
  const start = new Date(end.getTime() - days * 86400 * 1000);
  const fmt = d => d.toISOString().slice(0, 10);

  const params = new URLSearchParams({
    forms: 'D,D/A',
    dateRange: 'custom',
    startdt: fmt(start),
    enddt: fmt(end),
  });
  if (keyword && String(keyword).trim()) {
    params.set('q', `"${String(keyword).trim()}"`);
  }

  const r = await fetchWithTimeout(`https://efts.sec.gov/LATEST/search-index?${params.toString()}`, {
    headers: { 'User-Agent': SEC_UA, Accept: 'application/json' },
  });
  if (!r.ok) throw new Error(`SEC EDGAR EFTS HTTP ${r.status}`);
  const j = await r.json();
  const hits = j.hits?.hits || [];
  const filings = hits.slice(0, cap).map(h => {
    const s = h._source || {};
    const adsh = s.adsh || '';
    const cik = (s.ciks?.[0] || '').replace(/^0+/, '');
    const adshClean = adsh.replace(/-/g, '');
    return {
      company: s.display_names?.[0] || null,
      form: s.form || 'D',
      fileDate: s.file_date || null,
      location: s.biz_locations?.[0] || null,
      accessionNumber: adsh,
      edgarUrl: cik && adshClean ? `https://www.sec.gov/Archives/edgar/data/${cik}/${adshClean}/` : null,
    };
  });

  return {
    lookbackDays: days,
    keyword: keyword || null,
    totalMatches: j.hits?.total?.value ?? filings.length,
    returnedCount: filings.length,
    filings,
    hostedBatchApi: 'https://apify.com/spleylabs/sec-startup-funding-api',
  };
}

function probeTlsSocket(host, timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect(
      { host, port: 443, servername: host, rejectUnauthorized: true },
      () => {
        const cert = socket.getPeerCertificate();
        const eph = socket.getEphemeralKeyInfo?.() || {};
        const protocol = socket.getProtocol();
        const cipher = socket.getCipher()?.name || null;
        socket.end();
        resolve({
          protocol,
          cipher,
          keyExchange: eph.name || eph.type || null,
          keyExchangeBits: eph.size || null,
          certCurve: cert.asn1Curve || cert.nistCurve || null,
          certKeyBits: cert.bits || null,
          certIssuer: cert.issuer?.O || cert.issuer?.CN || null,
          certValidTo: cert.valid_to || null,
        });
      }
    );
    socket.setTimeout(timeoutMs, () => {
      socket.destroy();
      reject(new Error(`TLS timeout connecting to ${host}:443`));
    });
    socket.on('error', reject);
  });
}

async function probeDnssecKeys(host) {
  const apex = host.replace(/^www\./, '');
  try {
    const res = await fetchWithTimeout(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(apex)}&type=DNSKEY`,
      { headers: { Accept: 'application/dns-json' } },
      5000
    );
    if (!res.ok) return { enabled: false, algorithms: [], usesP256Alg13: false };
    const j = await res.json();
    const answers = (j.Answer || []).filter(a => a.type === 48);
    const algs = [...new Set(answers.map(a => Number(String(a.data || '').split(/\s+/)[2])).filter(Boolean))];
    return { enabled: answers.length > 0, algorithms: algs, usesP256Alg13: algs.includes(13) };
  } catch {
    return { enabled: false, algorithms: [], usesP256Alg13: false };
  }
}

async function auditPqcReadiness({ domain, includeDnssec = true }) {
  const clean = await assertSafeResolvedHost(
    String(domain || '')
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/.*$/, '')
      .replace(/:\d+$/, '')
      .toLowerCase()
  );
  const t0 = Date.now();
  const [tlsInfo, dnssec] = await Promise.all([
    probeTlsSocket(clean),
    includeDnssec ? probeDnssecKeys(clean) : Promise.resolve(null),
  ]);

  const hasHybridMlKem = /MLKEM|KYBER/i.test(String(tlsInfo.keyExchange || ''));
  const certUsesP256 = /prime256v1|secp256r1|P-256/i.test(String(tlsInfo.certCurve || ''));
  const isTls13 = tlsInfo.protocol === 'TLSv1.3';

  let score = 0;
  if (isTls13) score += 25;
  if (hasHybridMlKem) score += 50;
  if (!certUsesP256) score += 15;
  if (!dnssec || !dnssec.usesP256Alg13) score += 10;

  const findings = [];
  if (!hasHybridMlKem) {
    findings.push(
      `Classical key exchange (${tlsInfo.keyExchange || 'unknown'}) — enable X25519MLKEM768 hybrid KEX against Harvest-Now-Decrypt-Later.`
    );
  }
  if (certUsesP256) {
    findings.push('Leaf TLS certificate uses NIST P-256 (prime256v1) — track CA migration to P-384 / ML-DSA ahead of H1 2027 PQC guidance.');
  }
  if (dnssec?.usesP256Alg13) {
    findings.push('DNSSEC DNSKEY uses Algorithm 13 (ECDSAP256SHA256) — plan rollover to Algorithm 14 (P-384) or post-quantum DNSSEC.');
  }

  return {
    domain: clean,
    latencyMs: Date.now() - t0,
    pqcReadinessScore: score,
    grade: score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D',
    tls: { ...tlsInfo, isTls13, hasHybridMlKem, certUsesP256 },
    ...(dnssec ? { dnssec } : {}),
    findings,
    hostedBatchApi: 'https://apify.com/spleylabs',
  };
}

function topTokenCounts(matches, limit = 12) {
  const map = new Map();
  for (const raw of matches) {
    const k = raw.trim().toLowerCase();
    if (!k) continue;
    map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value, count]) => ({ value, count }));
}

async function fetchSafeTextResponse(
  url,
  { timeoutMs = 10000, maxBytes = 512 * 1024, maxHops = 3, accept = 'text/html,text/css;q=0.9,*/*;q=0.5' } = {}
) {
  let current = url;
  for (let hop = 0; hop <= maxHops; hop++) {
    const parsed = new URL(current);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error(`Blocked non-HTTP protocol: ${parsed.protocol}`);
    }
    await assertSafeResolvedHost(parsed.hostname);
    const res = await fetchWithTimeout(current, { headers: { Accept: accept }, redirect: 'manual' }, timeoutMs);
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      if (hop === maxHops) {
        return { ok: false, status: res.status, text: '', contentType: res.headers.get('content-type') || '', finalUrl: current };
      }
      current = new URL(res.headers.get('location'), current).toString();
      continue;
    }
    const contentType = res.headers.get('content-type') || '';
    const text = res.ok ? (await res.text()).slice(0, maxBytes) : '';
    return { ok: res.ok, status: res.status, text, contentType, finalUrl: current };
  }
  return { ok: false, status: 0, text: '', contentType: '', finalUrl: current };
}

async function fetchSafeBoundedText(url, timeoutMs = 10000, maxBytes = 512 * 1024) {
  const res = await fetchSafeTextResponse(url, { timeoutMs, maxBytes, maxHops: 3 });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${res.finalUrl}`);
  return res.text;
}

async function extractDesignMd({ url, maxStylesheets = 8 }) {
  const raw = String(url || '').trim();
  if (!raw) throw new Error('Provide a public website URL or domain (e.g. https://stripe.com)');
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const parsed = new URL(normalized);
  assertSafePublicHost(parsed.hostname);

  const t0 = Date.now();
  const html = await fetchSafeBoundedText(parsed.toString());
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, ' ').trim() || parsed.hostname;
  const themeColor = html.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;

  const cssChunks = [];
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)(?:<\/style>|$)/gi)) cssChunks.push(m[1]);

  const sheetLinks = [];
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    if (!/\brel=["'][^"']*stylesheet[^"']*["']/i.test(tag)) continue;
    const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
    if (!hrefMatch) continue;
    try {
      const abs = new URL(hrefMatch[1], parsed.toString());
      assertSafePublicHost(abs.hostname);
      sheetLinks.push(abs.toString());
    } catch {
      // skip blocked/invalid stylesheet URL
    }
  }
  const googleFonts = sheetLinks.filter(u => /fonts\.googleapis\.com/i.test(u));
  const cap = Math.min(Math.max(Number(maxStylesheets) || 8, 1), 12);
  const nonGoogle = sheetLinks.filter(u => !/fonts\.googleapis\.com/i.test(u));
  const externalSheets =
    nonGoogle.length <= cap ? nonGoogle : [...nonGoogle.slice(0, Math.ceil(cap / 2)), ...nonGoogle.slice(-Math.floor(cap / 2))];
  const fetchedSheets = await Promise.all(externalSheets.map(u => fetchSafeBoundedText(u, 7000, 256 * 1024).catch(() => '')));
  const combinedCss = [...cssChunks, ...fetchedSheets].join('\n');

  const colorMatches = [
    ...(combinedCss.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || []),
    ...(combinedCss.match(/(?:rgb|hsl|oklch|oklab|lch|lab)a?\([^)]{3,40}\)/gi) || []),
  ];
  const topColors = topTokenCounts(colorMatches, 12);

  const fontMatches = [];
  for (const m of combinedCss.matchAll(/font-family\s*:\s*([^;}{]+)[;}]/gi)) {
    const cleaned = m[1].replace(/!important/gi, '').trim().slice(0, 80);
    if (cleaned && !/inherit|initial|var\(/i.test(cleaned)) fontMatches.push(cleaned);
  }
  const topFonts = topTokenCounts(fontMatches, 8);

  const radiusMatches = [];
  for (const m of combinedCss.matchAll(/border-radius\s*:\s*([^;}{]+)[;}]/gi)) {
    const cleaned = m[1].replace(/!important/gi, '').trim().slice(0, 32);
    if (cleaned && !/inherit|initial|0(?:px)?$/i.test(cleaned)) radiusMatches.push(cleaned);
  }
  const topRadii = topTokenCounts(radiusMatches, 6);

  const semanticCssVars = [];
  const seenVars = new Set();
  for (const m of combinedCss.matchAll(/(--[a-zA-Z0-9_-]{2,40})\s*:\s*([^;}{]{1,60});/g)) {
    if (seenVars.has(m[1])) continue;
    seenVars.add(m[1]);
    if (/color|bg|surface|accent|brand|font|radius|text|primary/i.test(m[1])) {
      semanticCssVars.push({ name: m[1], value: m[2].trim() });
    }
    if (semanticCssVars.length >= 20) break;
  }

  const designMd = [
    `# DESIGN.md — ${title}`,
    '',
    `> Extracted live from \`https://${parsed.hostname}\` via Spley Labs zero-dependency design-token analyzer.`,
    '',
    '## 1. Color Palette',
    ...(themeColor ? [`- **Theme Color (\`<meta>\`):** \`${themeColor}\``] : []),
    ...(topColors.length ? topColors.map(c => `- \`${c.value}\` (${c.count}x)`) : ['- No explicit hex/rgb colors found in sampled CSS']),
    '',
    '## 2. Typography',
    ...(googleFonts.length ? [`- **Google Fonts:** ${googleFonts.join(', ')}`] : []),
    ...(topFonts.length ? topFonts.map(f => `- \`${f.value}\` (${f.count}x)`) : ['- System / CSS-variable font stack']),
    '',
    '## 3. Shape & Radii',
    ...(topRadii.length ? topRadii.map(r => `- \`border-radius: ${r.value}\` (${r.count}x)`) : ['- Standard default radii']),
    '',
    '## 4. Semantic CSS Custom Properties',
    ...(semanticCssVars.length ? semanticCssVars.map(v => `- \`${v.name}: ${v.value};\``) : ['- None detected in sampled stylesheets']),
    '',
  ].join('\n');

  return {
    domain: parsed.hostname,
    title,
    latencyMs: Date.now() - t0,
    stylesheetsScanned: externalSheets.length,
    themeColor,
    tokenCount: topColors.length + topFonts.length + semanticCssVars.length,
    topColors,
    topFonts,
    topRadii,
    semanticCssVars,
    designMd,
    hostedBatchApi: 'https://apify.com/spleylabs',
  };
}

const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ClaudeBot',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
];

function parseRobotsAiPolicy(robotsText) {
  const groups = new Map();
  let activeAgents = [];
  let sawRule = false;
  for (const rawLine of String(robotsText || '').split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) {
      activeAgents = [];
      sawRule = false;
      continue;
    }
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (key === 'user-agent') {
      if (sawRule) {
        activeAgents = [];
        sawRule = false;
      }
      const ua = val.toLowerCase();
      if (!groups.has(ua)) groups.set(ua, { allow: [], disallow: [] });
      activeAgents.push(ua);
    } else if ((key === 'allow' || key === 'disallow') && activeAgents.length) {
      sawRule = true;
      for (const ua of activeAgents) {
        groups.get(ua)[key].push(val);
      }
    }
  }
  const wildcard = groups.get('*') || { allow: [], disallow: [] };
  const wildcardBlocked = wildcard.disallow.includes('/') && !wildcard.allow.includes('/');
  const policy = {};
  for (const bot of AI_CRAWLERS) {
    const g = groups.get(bot.toLowerCase());
    if (g) {
      const blocked = g.disallow.includes('/') && !g.allow.includes('/');
      policy[bot] = blocked ? 'disallowed' : 'allowed_explicit';
    } else {
      policy[bot] = wildcardBlocked ? 'disallowed_wildcard' : 'allowed_default';
    }
  }
  return policy;
}

function isRealTextManifest(res) {
  if (!res.ok) return false;
  const trimmed = res.text.trim();
  if (trimmed.length < 15) return false;
  if (/^\s*<(?:!doctype|html|head|body)/i.test(trimmed.slice(0, 200))) return false;
  return true;
}

function isRealJsonManifest(res) {
  if (!res.ok) return false;
  try {
    const parsed = JSON.parse(res.text);
    return Boolean(parsed && typeof parsed === 'object');
  } catch {
    return false;
  }
}

async function auditAgenticReadiness({ domain }) {
  const cleanHost = String(domain || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .toLowerCase();
  const host = await assertSafeResolvedHost(cleanHost);
  const t0 = Date.now();
  const base = `https://${host}`;
  const probe = url =>
    fetchSafeTextResponse(url, {
      timeoutMs: 8000,
      maxBytes: 256 * 1024,
      maxHops: 3,
      accept: 'text/plain,application/json,text/html;q=0.8,*/*;q=0.5',
    }).catch(() => ({ ok: false, status: 0, text: '', contentType: '' }));

  const [homeRes, robotsRes, llmsRes, x402Res, agentCardRes, ucpRes, erc8004Res] = await Promise.all([
    probe(`${base}/`),
    probe(`${base}/robots.txt`),
    probe(`${base}/llms.txt`),
    probe(`${base}/.well-known/x402`),
    probe(`${base}/.well-known/agent-card.json`),
    probe(`${base}/.well-known/ucp`),
    probe(`${base}/.well-known/agent-registration.json`),
  ]);

  const hasRobots = isRealTextManifest(robotsRes);
  const robotsFallbackState =
    robotsRes.status === 404 || robotsRes.status === 410 ? 'allowed_no_robots' : `unknown_http_${robotsRes.status || 0}`;
  const aiCrawlerPolicy = hasRobots
    ? parseRobotsAiPolicy(robotsRes.text)
    : Object.fromEntries(AI_CRAWLERS.map(b => [b, robotsFallbackState]));
  const allowedBots = Object.values(aiCrawlerPolicy).filter(v => v.startsWith('allowed')).length;
  const hasLlmsTxt = isRealTextManifest(llmsRes);
  const hasX402 = isRealJsonManifest(x402Res);
  const hasAgentCard = isRealJsonManifest(agentCardRes);
  const hasUcp = isRealJsonManifest(ucpRes);
  const hasErc8004 = isRealJsonManifest(erc8004Res);

  const jsonLdTypes = [];
  if (homeRes.ok) {
    for (const m of homeRes.text.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const parsed = JSON.parse(m[1].trim());
        const list = Array.isArray(parsed) ? parsed : parsed['@graph'] ? parsed['@graph'] : [parsed];
        for (const node of list) {
          if (node?.['@type']) {
            const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
            jsonLdTypes.push(...types.map(String));
          }
        }
      } catch {
        // ignore malformed JSON-LD blocks
      }
    }
  }
  const uniqueJsonLd = [...new Set(jsonLdTypes)];

  let score = 0;
  score += Math.round((allowedBots / AI_CRAWLERS.length) * 35);
  if (hasLlmsTxt) score += 25;
  if (uniqueJsonLd.length > 0) score += 20;
  if (hasAgentCard || hasX402 || hasUcp || hasErc8004) score += 20;

  return {
    domain: host,
    latencyMs: Date.now() - t0,
    agenticReadinessScore: score,
    grade: score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : 'D',
    aiCrawlerPolicy,
    allowedAiCrawlers: `${allowedBots}/${AI_CRAWLERS.length}`,
    manifests: {
      robotsTxt: hasRobots,
      llmsTxt: hasLlmsTxt,
      llmsTxtBytes: hasLlmsTxt ? Buffer.byteLength(llmsRes.text, 'utf8') : 0,
      x402: hasX402,
      agentCardA2A: hasAgentCard,
      ucpCommerce: hasUcp,
      erc8004Registration: hasErc8004,
    },
    jsonLdTypes: uniqueJsonLd,
    hostedBatchApi: 'https://apify.com/spleylabs',
  };
}

const TOOL_HANDLERS = {
  get_youtube_transcript: getYoutubeTranscript,
  get_youtube_channel_profile: getYoutubeChannelProfile,
  get_shopify_catalog: getShopifyCatalog,
  get_app_store_reviews: getAppStoreReviews,
  get_remote_tech_jobs: getRemoteTechJobs,
  get_sec_form_d_filings: getSecFormDFilings,
  audit_pqc_readiness: auditPqcReadiness,
  extract_design_md: extractDesignMd,
  audit_agentic_readiness: auditAgenticReadiness,
};

const TOOLS = [
  {
    name: 'get_youtube_transcript',
    description:
      'Extract full YouTube video transcript, metadata, optional [MM:SS] Markdown, and optional RAG-ready chunks with timestamp deep links (zero API key, zero proxy). For channel/playlist batch scale ($1/1K videos) use apify.com/spleylabs/youtube-transcript-scraper.',
    inputSchema: {
      type: 'object',
      properties: {
        videoUrl: { type: 'string', description: 'YouTube video URL (watch, youtu.be, shorts, live) or 11-char video ID' },
        language: { type: 'string', description: 'Preferred ISO language code (default: en)' },
        includeRagChunks: { type: 'boolean', description: 'Return overlapping RAG chunks with deepLinkUrl timestamps (default: false)' },
        chunkSizeWords: { type: 'integer', description: 'Target words per RAG chunk (50-1500, default: 200)' },
        includeMarkdown: { type: 'boolean', description: 'Return [MM:SS] timestamped Markdown transcript (default: false)' },
      },
      required: ['videoUrl'],
    },
  },
  {
    name: 'get_youtube_channel_profile',
    description:
      'Extract YouTube channel ID, subscriber count, description, public business emails, social links, and up to 15 latest videos via RSS (zero API key, zero proxy). For batch creator outreach ($2/1K channels) use apify.com/spleylabs/youtube-channel-email-scraper.',
    inputSchema: {
      type: 'object',
      properties: {
        channel: { type: 'string', description: 'YouTube @handle (e.g. @3blue1brown), full channel URL, or UC... channel ID' },
        includeLatestVideos: { type: 'boolean', description: 'Fetch latest videos via official YouTube RSS feed (default: true)' },
        maxVideos: { type: 'integer', description: 'Max latest videos to return (1-15, default: 10)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'get_shopify_catalog',
    description:
      'Fetch live Shopify store products, prices, compare-at discounts, stock availability, installed apps (Klaviyo, Yotpo, Recharge, Judge.me, Gorgias), and /llms.txt readiness via zero-proxy HTTP. For multi-store batch catalogs ($0.80/1K) use apify.com/spleylabs/shopify-catalog-intel.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: { type: 'string', description: 'Shopify store domain (e.g. allbirds.com or gymshark.com)' },
        limit: { type: 'integer', description: 'Max products (1-50, default: 15)' },
        detectApps: { type: 'boolean', description: 'Inspect homepage for installed Shopify apps & /llms.txt (default: true)' },
      },
      required: ['domain'],
    },
  },
  {
    name: 'get_app_store_reviews',
    description:
      'Fetch latest iOS App Store user reviews by numeric App ID or appQuery name, with automatic deterministic bug, billing, churn, and feature-request tagging. For unified iOS + Google Play multi-country scale ($0.10/1K reviews) use apify.com/spleylabs/app-store-review-intel.',
    inputSchema: {
      type: 'object',
      properties: {
        appId: { type: 'string', description: 'Numeric Apple App Store ID (e.g. 6448311069 for ChatGPT)' },
        appQuery: { type: 'string', description: 'Optional app name auto-resolved via iTunes Search API (e.g. "Notion")' },
        country: { type: 'string', description: '2-letter ISO country code (default: us)' },
        limit: { type: 'integer', description: 'Max reviews (1-50, default: 20)' },
      },
    },
  },
  {
    name: 'get_remote_tech_jobs',
    description:
      'Query live direct company ATS job boards on Greenhouse or Ashby with zero ghost jobs and optional keyword filter. For multi-company ATS + RemoteOK/HN salary-normalized aggregation use apify.com/spleylabs/remote-tech-jobs-api.',
    inputSchema: {
      type: 'object',
      properties: {
        ats: { type: 'string', enum: ['greenhouse', 'ashby'], description: 'ATS provider (default: greenhouse)' },
        companySlug: { type: 'string', description: 'Company board token (e.g. anthropic, stripe, cloudflare, linear)' },
        keyword: { type: 'string', description: 'Optional case-insensitive keyword filter (e.g. engineer, ai, security)' },
        limit: { type: 'integer', description: 'Max jobs returned (1-50, default: 15)' },
      },
      required: ['companySlug'],
    },
  },
  {
    name: 'get_sec_form_d_filings',
    description:
      'Search recent U.S. SEC EDGAR Form D & D/A private-placement startup fundraising filings via official EFTS API. For XML-parsed capital raised, SAFE/equity terms, and named executives use apify.com/spleylabs/sec-startup-funding-api.',
    inputSchema: {
      type: 'object',
      properties: {
        lookbackDays: { type: 'integer', description: 'Number of recent days (1-30, default: 7)' },
        keyword: { type: 'string', description: 'Optional search keyword (e.g. AI, Robotics, Biotech)' },
        limit: { type: 'integer', description: 'Max filings returned (1-50, default: 15)' },
      },
    },
  },
  {
    name: 'audit_pqc_readiness',
    description:
      'Audit any public domain live via native Node TLS for Post-Quantum Cryptography (X25519MLKEM768 hybrid KEX vs classical X25519), leaf certificate NIST P-256 exposure, and DoH DNSSEC Alg 13 P-256 keys (zero API key, zero proxy).',
    inputSchema: {
      type: 'object',
      properties: {
        domain: { type: 'string', description: 'Public domain to probe (e.g. anthropic.com, stripe.com, github.com)' },
        includeDnssec: { type: 'boolean', description: 'Query Cloudflare DoH DNSKEY for DNSSEC Alg 13 P-256 exposure (default: true)' },
      },
      required: ['domain'],
    },
  },
  {
    name: 'extract_design_md',
    description:
      'Extract real colors, typography, border-radius tokens, and semantic CSS custom properties from any live public website and generate a drop-in DESIGN.md specification for AI coding agents (zero API key, zero browser).',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'Public website URL or domain (e.g. https://stripe.com, https://vercel.com)' },
        maxStylesheets: { type: 'integer', description: 'Max external CSS stylesheets to inspect (1-12, default: 8)' },
      },
      required: ['url'],
    },
  },
  {
    name: 'audit_agentic_readiness',
    description:
      'Audit any public domain live for GEO/AEO & agentic commerce readiness: /robots.txt AI crawler policy matrix (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended), /llms.txt, /.well-known/{x402,agent-card.json,ucp,agent-registration.json}, and JSON-LD schema types -> 0-100 score (zero API key, zero proxy).',
    inputSchema: {
      type: 'object',
      properties: {
        domain: { type: 'string', description: 'Public domain to audit (e.g. stripe.com, anthropic.com, allbirds.com)' },
      },
      required: ['domain'],
    },
  },
];

async function runCliMode(argv) {
  if (argv.includes('--version') || argv.includes('-v')) {
    console.log(`${SERVER_INFO.name} v${SERVER_INFO.version}`);
    return true;
  }
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(`Spley Labs Zero-Dependency MCP Server v${SERVER_INFO.version}

Usage:
  spley-mcp-data-apis                                      Start stdio MCP server (for Claude/Cursor/Windsurf)
  spley-mcp-data-apis --list-tools                         Print available tools as JSON
  spley-mcp-data-apis --tool <name> --args '<json>'        Invoke a single tool directly from CLI
  spley-mcp-data-apis --smoke-test                         Run live verification across all 9 tools

Hosted batch APIs (100-10,000+ records): https://apify.com/spleylabs`);
    return true;
  }
  if (argv.includes('--list-tools')) {
    console.log(JSON.stringify(TOOLS.map(t => ({ name: t.name, description: t.description })), null, 2));
    return true;
  }
  if (argv.includes('--smoke-test')) {
    const cases = [
      ['get_youtube_transcript', { videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', includeRagChunks: true }],
      ['get_youtube_channel_profile', { channel: '@3blue1brown', maxVideos: 3 }],
      ['get_shopify_catalog', { domain: 'allbirds.com', limit: 3 }],
      ['get_app_store_reviews', { appId: '6448311069', limit: 5 }],
      ['get_remote_tech_jobs', { ats: 'ashby', companySlug: 'linear', limit: 5 }],
      ['get_sec_form_d_filings', { lookbackDays: 7, limit: 5 }],
      ['audit_pqc_readiness', { domain: 'anthropic.com' }],
      ['extract_design_md', { url: 'https://stripe.com', maxStylesheets: 4 }],
      ['audit_agentic_readiness', { domain: 'stripe.com' }],
    ];
    let passed = 0;
    for (const [name, args] of cases) {
      const t0 = Date.now();
      try {
        const res = await TOOL_HANDLERS[name](args);
        const ms = Date.now() - t0;
        const count =
          res.segmentCount ??
          res.latestVideosCount ??
          res.count ??
          res.returnedCount ??
          res.tokenCount ??
          res.pqcReadinessScore ??
          res.agenticReadinessScore ??
          0;
        if (count > 0) passed++;
        console.log(`${count > 0 ? 'PASS' : 'WARN'} ${name} (${ms}ms) -> metric=${count}`);
      } catch (err) {
        console.error(`FAIL ${name} (${Date.now() - t0}ms): ${err.message}`);
      }
    }
    console.log(`\nSmoke test summary: ${passed}/${cases.length} tools returned live data.`);
    process.exit(passed === cases.length ? 0 : 1);
  }
  const toolIdx = argv.indexOf('--tool');
  if (toolIdx !== -1) {
    const name = argv[toolIdx + 1];
    const fn = TOOL_HANDLERS[name];
    if (!fn) {
      console.error(`Unknown tool: ${name}. Available: ${Object.keys(TOOL_HANDLERS).join(', ')}`);
      process.exit(1);
    }
    const argsIdx = argv.indexOf('--args');
    const args = argsIdx !== -1 ? JSON.parse(argv[argsIdx + 1] || '{}') : {};
    const out = await fn(args);
    console.log(JSON.stringify(out, null, 2));
    return true;
  }
  return false;
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const handledCli = await runCliMode(process.argv.slice(2));
if (!handledCli) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async line => {
    if (!line.trim()) return;
    let req;
    try {
      req = JSON.parse(line);
    } catch {
      return;
    }
    const { id, method, params } = req;
    if (method && method.startsWith('notifications/')) return;
    try {
      if (method === 'initialize') {
        const requested = params?.protocolVersion;
        const protocolVersion = SUPPORTED_PROTOCOLS.has(requested) ? requested : DEFAULT_PROTOCOL;
        return send({
          jsonrpc: '2.0',
          id,
          result: { protocolVersion, capabilities: { tools: {} }, serverInfo: SERVER_INFO },
        });
      }
      if (method === 'ping') {
        return send({ jsonrpc: '2.0', id, result: {} });
      }
      if (method === 'tools/list') {
        return send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      }
      if (method === 'tools/call') {
        const name = params?.name;
        const fn = TOOL_HANDLERS[name];
        if (!fn) throw new Error(`Unknown tool: ${name}`);
        const data = await fn(params?.arguments || {});
        return send({
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        });
      }
      if (id !== undefined) {
        return send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
      }
    } catch (err) {
      if (id !== undefined) {
        return send({
          jsonrpc: '2.0',
          id,
          result: { isError: true, content: [{ type: 'text', text: `Error: ${err.message}` }] },
        });
      }
    }
  });
}
