#!/usr/bin/env node
/**
 * Spley Labs Quickstart (Node.js 18+, ZERO npm dependencies)
 *
 * Demonstrates:
 *   1. Calling the local zero-proxy stdio MCP server over JSON-RPC 2.0 (0 API keys)
 *   2. Calling hosted batch Apify APIs over REST when APIFY_TOKEN is set
 *
 * Run:
 *   node examples/quickstart.mjs
 *   APIFY_TOKEN=apify_api_xxx node examples/quickstart.mjs
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.resolve(__dirname, '..', 'index.mjs');

function callLocalMcp(toolName, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'pipe'] });
    let buf = '';
    proc.stdout.on('data', chunk => {
      buf += chunk.toString();
      for (const line of buf.split('\n')) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.id === 2) {
            proc.kill();
            if (msg.result?.isError) return reject(new Error(msg.result.content?.[0]?.text));
            return resolve(JSON.parse(msg.result.content[0].text));
          }
        } catch {
          // incomplete line
        }
      }
    });
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }) + '\n');
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: toolName, arguments: args } }) + '\n');
  });
}

// 1. Local zero-proxy MCP call (zero API key, zero proxy, zero npm packages)
const transcript = await callLocalMcp('get_youtube_transcript', {
  videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  includeRagChunks: true,
  chunkSizeWords: 150,
});
console.log('Local MCP -> get_youtube_transcript:', {
  title: transcript.title,
  segments: transcript.segmentCount,
  ragChunks: transcript.ragChunks?.length,
  firstDeepLink: transcript.ragChunks?.[0]?.deepLinkUrl,
});

const reviews = await callLocalMcp('get_app_store_reviews', {
  appQuery: 'Notion',
  country: 'us',
  limit: 5,
});
console.log('Local MCP -> get_app_store_reviews:', {
  app: reviews.resolvedAppName,
  count: reviews.count,
  averageRating: reviews.averageRating,
  issueTagCounts: reviews.issueTagCounts,
});

// 2. Optional Hosted Batch Scale via Apify REST API (iOS + Android + Multi-Country)
if (process.env.APIFY_TOKEN) {
  const res = await fetch(
    'https://api.apify.com/v2/acts/spleylabs~app-store-review-intel/run-sync-get-dataset-items',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.APIFY_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        store: 'both',
        appQuery: 'Notion',
        appleAppId: '',
        googleAppId: '',
        countries: ['us'],
        maxReviewsPerStore: 10,
      }),
    }
  );
  const items = await res.json();
  console.log(`Hosted Batch API -> spleylabs/app-store-review-intel returned ${items.length} reviews.`);
} else {
  console.log('Tip: set APIFY_TOKEN to test hosted multi-country batch scale at https://apify.com/spleylabs');
}
