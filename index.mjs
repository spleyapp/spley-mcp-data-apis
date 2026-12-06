#!/usr/bin/env node
/**
 * Spley Labs — Zero-Dependency Local + Hosted MCP Server (JSON-RPC 2.0 over stdio)
 *
 * Works out of the box with ZERO npm dependencies for live single-item calls
 * (YouTube transcripts, YouTube channel profiles & emails, Shopify store catalogs,
 * Apple App Store reviews), and connects seamlessly to hosted batch APIs at:
 * https://apify.com/spleylabs
 */
import readline from 'node:readline';

const SERVER_INFO = { name: 'spley-mcp-data-apis', version: '1.1.0' };
const PROTOCOL_VERSION = '2024-11-05';

function extractVideoId(input) {
    const s = String(input || '').trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
    for (const re of [/[?&]v=([a-zA-Z0-9_-]{11})/, /youtu\.be\/([a-zA-Z0-9_-]{11})/, /youtube\.com\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/]) {
        const m = s.match(re);
        if (m) return m[1];
    }
    return null;
}

function decodeHtml(str) {
    return String(str || '')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'")
        .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
        .replace(/\s+/g, ' ').trim();
}

async function getYoutubeTranscript({ videoUrl, language = 'en' }) {
    const videoId = extractVideoId(videoUrl);
    if (!videoId) throw new Error('Invalid YouTube URL or 11-char video ID');
    const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)' },
        body: JSON.stringify({ videoId, context: { client: { clientName: 'IOS', clientVersion: '20.10.4', deviceModel: 'iPhone16,2', hl: 'en', gl: 'US' } } }),
    });
    const data = await res.json();
    const vd = data.videoDetails || {};
    const tracks = data.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    const chosen = tracks.find(t => t.languageCode === language && t.kind !== 'asr') || tracks.find(t => t.languageCode?.startsWith(language)) || tracks[0];
    let segments = [];
    if (chosen?.baseUrl) {
        const xml = await fetch(chosen.baseUrl).then(r => r.text());
        for (const m of xml.matchAll(/<text\s+start="([^"]+)"(?:\s+dur="([^"]+)")?[^>]*>([\s\S]*?)<\/text>/g)) {
            const text = decodeHtml(m[3].replace(/<[^>]+>/g, ''));
            if (text) segments.push({ startSec: Number(parseFloat(m[1]).toFixed(2)), text });
        }
    }
    return {
        videoId,
        title: vd.title,
        channel: vd.author,
        views: vd.viewCount ? Number(vd.viewCount) : null,
        language: chosen?.languageCode || null,
        segmentCount: segments.length,
        fullText: segments.map(s => s.text).join(' '),
        hostedBatchApi: 'https://apify.com/spleylabs/youtube-transcript-scraper',
    };
}

async function getShopifyCatalog({ domain, limit = 15 }) {
    const clean = String(domain || '').replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();
    if (!clean) throw new Error('Provide a Shopify store domain (e.g. allbirds.com)');
    const max = Math.min(Math.max(Number(limit) || 15, 1), 50);
    const r = await fetch(`https://${clean}/products.json?limit=${max}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error(`HTTP ${r.status} fetching products.json from ${clean}`);
    const j = await r.json();
    const products = (j.products || []).map(p => ({
        id: p.id,
        title: p.title,
        vendor: p.vendor,
        productType: p.product_type,
        price: p.variants?.[0]?.price,
        available: p.variants?.some(v => v.available),
        url: `https://${clean}/products/${p.handle}`,
    }));
    return {
        domain: clean,
        count: products.length,
        products,
        hostedBatchApi: 'https://apify.com/spleylabs/shopify-catalog-intel',
    };
}

async function getAppStoreReviews({ appId, country = 'us', limit = 20 }) {
    const id = String(appId || '').replace(/[^0-9]/g, '');
    if (!id) throw new Error('Provide numeric iOS App Store ID (e.g. 389801252)');
    const r = await fetch(`https://itunes.apple.com/${country}/rss/customerreviews/id=${id}/sortBy=mostRecent/json`);
    if (!r.ok) throw new Error(`App Store RSS HTTP ${r.status}`);
    const j = await r.json();
    const entries = (j.feed?.entry || []).slice(0, Math.min(Number(limit) || 20, 50)).map(e => ({
        author: e.author?.name?.label,
        rating: Number(e['im:rating']?.label),
        version: e['im:version']?.label,
        title: e.title?.label,
        content: e.content?.label,
        updated: e.updated?.label,
    }));
    return {
        appId: id,
        country,
        count: entries.length,
        reviews: entries,
        hostedBatchApi: 'https://apify.com/spleylabs/app-store-review-intel',
    };
}

const TOOLS = [
    {
        name: 'get_youtube_transcript',
        description: 'Extract full transcript and video metadata from any YouTube URL or video ID (zero API key, zero proxy). For batch channels/lists use apify.com/spleylabs/youtube-transcript-scraper.',
        inputSchema: {
            type: 'object',
            properties: {
                videoUrl: { type: 'string', description: 'YouTube video URL or 11-char video ID' },
                language: { type: 'string', description: 'Preferred ISO language code (default: en)' },
            },
            required: ['videoUrl'],
        },
    },
    {
        name: 'get_shopify_catalog',
        description: 'Fetch live Shopify store products, prices, variants, and availability via zero-proxy HTTP. For multi-store catalogs & tech-stack audits use apify.com/spleylabs/shopify-catalog-intel.',
        inputSchema: {
            type: 'object',
            properties: {
                domain: { type: 'string', description: 'Shopify store domain (e.g. gymshark.com)' },
                limit: { type: 'integer', description: 'Max products (1-50, default 15)' },
            },
            required: ['domain'],
        },
    },
    {
        name: 'get_app_store_reviews',
        description: 'Fetch latest iOS App Store user reviews, ratings, and versions by numeric App ID. For unified iOS + Google Play + churn/bug tagging use apify.com/spleylabs/app-store-review-intel.',
        inputSchema: {
            type: 'object',
            properties: {
                appId: { type: 'string', description: 'Numeric Apple App Store ID (e.g. 544007664)' },
                country: { type: 'string', description: '2-letter country code (default: us)' },
                limit: { type: 'integer', description: 'Max reviews (1-50, default 20)' },
            },
            required: ['appId'],
        },
    },
];

function send(msg) {
    process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', async (line) => {
    if (!line.trim()) return;
    let req;
    try { req = JSON.parse(line); } catch { return; }
    const { id, method, params } = req;
    if (method === 'notifications/initialized') return;
    try {
        if (method === 'initialize') {
            return send({ jsonrpc: '2.0', id, result: { protocolVersion: PROTOCOL_VERSION, capabilities: { tools: {} }, serverInfo: SERVER_INFO } });
        }
        if (method === 'tools/list') {
            return send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
        }
        if (method === 'tools/call') {
            const name = params?.name;
            const args = params?.arguments || {};
            let data;
            if (name === 'get_youtube_transcript') data = await getYoutubeTranscript(args);
            else if (name === 'get_shopify_catalog') data = await getShopifyCatalog(args);
            else if (name === 'get_app_store_reviews') data = await getAppStoreReviews(args);
            else throw new Error(`Unknown tool: ${name}`);
            return send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] } });
        }
        if (id !== undefined) {
            return send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
        }
    } catch (err) {
        if (id !== undefined) {
            return send({ jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: `Error: ${err.message}` }] } });
        }
    }
});
