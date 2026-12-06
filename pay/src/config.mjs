/**
 * Canonical network configs, verified SpleyLabs self-custody USDC wallets,
 * SKU catalog, and strict 0% RU/BY buyer compliance rules.
 * Zero Node-only imports so this module works identically in Node 24, Deno, and Cloudflare Workers.
 */

export const SPLEY_WALLETS = Object.freeze({
  evm: "0xa32816145ddB4c141E635022fE50917f3ec4b978",
  solana: "7dhXhA8b3CPP8oZDK8kF74jPWmHnwK8ykDUNyFZecce4",
});

export const ERC20_TRANSFER_TOPIC =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

export const EVM_CHAINS = Object.freeze({
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    usdcContract: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    decimals: 6,
    minConfirmations: 2,
    explorerTx: "https://basescan.org/tx/",
    rpcUrls: [
      "https://mainnet.base.org",
      "https://base-rpc.publicnode.com",
    ],
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    usdcContract: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
    decimals: 6,
    minConfirmations: 2,
    explorerTx: "https://arbiscan.io/tx/",
    rpcUrls: [
      "https://arb1.arbitrum.io/rpc",
      "https://arbitrum-one-rpc.publicnode.com",
    ],
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    usdcContract: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
    decimals: 6,
    minConfirmations: 5,
    explorerTx: "https://polygonscan.com/tx/",
    rpcUrls: [
      "https://polygon-bor-rpc.publicnode.com",
      "https://polygon.drpc.org",
    ],
  },
});

export const SOLANA_MAINNET = Object.freeze({
  name: "Solana Mainnet",
  usdcMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  decimals: 6,
  explorerTx: "https://solscan.io/tx/",
  rpcUrls: [
    "https://solana-rpc.publicnode.com",
    "https://api.mainnet-beta.solana.com",
  ],
});

export const SKU_CATALOG = Object.freeze({
  "pqc-audit-pack-100": {
    sku: "pqc-audit-pack-100",
    group: "PQC-Radar (Post-Quantum TLS & CBOM)",
    title: "100-Domain PQC Readiness & P-256 Exposure Scorecard (One-Time)",
    amountUsd: 99,
    billing: "one-time",
    deliverable:
      "Full verified cryptographic audit pack (JSON + JSONL + CSV + CycloneDX 1.6 CBOM + Markdown executive remediation report) for 100 enterprise domains.",
  },
  "pqc-cbom-enterprise-mo": {
    sku: "pqc-cbom-enterprise-mo",
    group: "PQC-Radar (Post-Quantum TLS & CBOM)",
    title: "Enterprise 100-Domain PQC & P-256 Live CBOM Feed (Monthly)",
    amountUsd: 199,
    billing: "monthly",
    deliverable:
      "Weekly verified JSON+CSV+CycloneDX 1.6 Cryptographic Bill of Materials (TLS ML-KEM, leaf P-256 cert, DNSSEC Alg 13, OIDC/JWKS ES256) for 100 target domains.",
  },
  "pqc-custom-fleet-500": {
    sku: "pqc-custom-fleet-500",
    group: "PQC-Radar (Post-Quantum TLS & CBOM)",
    title: "PQC-Radar — Custom 500-Domain Enterprise ML-KEM/P-256 & CycloneDX 1.6 CBOM Audit",
    amountUsd: 299,
    billing: "one-time",
    deliverable:
      "Custom live scan of up to 500 enterprise/vendor domains with CycloneDX 1.6 CBOM JSON, executive Markdown scorecard, and H1-2027 remediation matrix.",
  },
  "agentguard-pack-100": {
    sku: "agentguard-pack-100",
    group: "AgentGuard (MCP & x402 Supply-Chain Security)",
    title: "AgentGuard — 100+ Live MCP Registry & PayAI x402 Supply-Chain Audit Pack (One-Time)",
    amountUsd: 199,
    billing: "one-time",
    deliverable:
      "Full verified JSON+JSONL+CSV pre-flight security benchmark (106 live MCP & PayAI x402 endpoints with CLEAR/HOLD/ABORT verdicts, canonical USDC checks, and remediation report).",
  },
  "agentguard-enterprise-mo": {
    sku: "agentguard-enterprise-mo",
    group: "AgentGuard (MCP & x402 Supply-Chain Security)",
    title: "AgentGuard — Continuous MCP & x402 Supply-Chain Allowlist Monitor (Monthly)",
    amountUsd: 299,
    billing: "monthly",
    deliverable:
      "Weekly automated allowlist refresh across Official MCP Registry + x402 mainnet endpoints with Trojan-Source/exfil/canonical-USDC delta alerts.",
  },
  "agentic-geo-index-99": {
    sku: "agentic-geo-index-99",
    group: "Agentic-GEO & DESIGN.md Readiness",
    title: "Agentic-GEO & DESIGN.md Readiness Index — 100+ Global Brands Pack (One-Time)",
    amountUsd: 99,
    billing: "one-time",
    deliverable:
      "Full 100+ global brand AI-crawler/llms.txt/well-known readiness matrix + extracted DESIGN.md design token sheets (JSON+CSV+JSONL).",
  },
  "agentic-geo-monitor-199": {
    sku: "agentic-geo-monitor-199",
    group: "Agentic-GEO & DESIGN.md Readiness",
    title: "Agentic-GEO — Weekly Agency AI-Readiness & DESIGN.md Monitor (Monthly)",
    amountUsd: 199,
    billing: "monthly",
    deliverable:
      "Weekly refreshed technical GEO/llms.txt/robots.txt/DESIGN.md monitoring feed across your agency's target brand roster.",
  },
  "agentic-geo-fleet-299": {
    sku: "agentic-geo-fleet-299",
    group: "Agentic-GEO & DESIGN.md Readiness",
    title: "Agentic-GEO — Custom 500-Brand Agency Prospecting Pack (One-Time)",
    amountUsd: 299,
    billing: "one-time",
    deliverable:
      "Custom live scan of up to 500 prospect domains with readiness grades, AI-crawler gaps, and white-label remediation scorecards.",
  },
  "sponsorgraph-pack-79": {
    sku: "sponsorgraph-pack-79",
    group: "SponsorGraph AI (B2B Creator & Brand Intel)",
    title: "SponsorGraph AI — Full 100+ Verified B2B Tech YouTube Creator & Brand Graph Pack",
    amountUsd: 79,
    billing: "one-time",
    deliverable:
      "Full verified JSON+CSV+JSONL pack of 100+ active Tech/AI/DevTools/Web3 YouTube creators with MX-verified business emails, sponsor portals, and reverse brand placement graph.",
  },
  "sponsorgraph-feed-149": {
    sku: "sponsorgraph-feed-149",
    group: "SponsorGraph AI (B2B Creator & Brand Intel)",
    title: "SponsorGraph AI — Bi-Weekly Verified Sponsorship Intelligence Feed (Monthly)",
    amountUsd: 149,
    billing: "monthly",
    deliverable:
      "Bi-weekly refreshed creator contact database + newly detected B2B YouTube sponsorship placements with verbatim video disclosure evidence.",
  },
  "sponsorgraph-custom-249": {
    sku: "sponsorgraph-custom-249",
    group: "SponsorGraph AI (B2B Creator & Brand Intel)",
    title: "SponsorGraph AI — Custom Vertical Creator & Sponsor Graph Build",
    amountUsd: 249,
    billing: "one-time",
    deliverable:
      "Custom-targeted 100+ creator sponsorship intelligence dataset & verified outreach pack for your exact B2B vertical.",
  },
  "youtube-creator-email-pack-500": {
    sku: "youtube-creator-email-pack-500",
    group: "Custom & Enterprise Pipelines",
    title: "500 Verified Tech/AI YouTube Creator Emails & Rate Signals",
    amountUsd: 149,
    billing: "one-time",
    deliverable:
      "Deduplicated CSV+JSON of 500 active YouTube channels with canonical channelId, verified business email, subscriber/view velocity, and niche tags.",
  },
  "app-churn-intel-mo": {
    sku: "app-churn-intel-mo",
    group: "ChurnPulse AI (Dual-Store App Churn Intel)",
    title: "ChurnPulse AI — 36+ AI/SaaS/Fintech Dual-Store 1-2 Star Churn & Switch-Intent Feed (Monthly)",
    amountUsd: 149,
    billing: "monthly",
    deliverable:
      "Weekly dual-store Apple App Store + Google Play 1-2 star churn feed (3,240+ live reviews across 36 apps, billing/crash/login pain metrics, and verbatim App-to-Rival switch-intent battlecards in JSON/JSONL/CSV).",
  },
  "custom-data-pipeline": {
    sku: "custom-data-pipeline",
    group: "Custom & Enterprise Pipelines",
    title: "Custom Zero-Proxy Data / MCP / n8n / x402 Pipeline",
    amountUsd: 500,
    billing: "one-time",
    deliverable:
      "Production-hardened custom extractor, MCP server, or n8n automation delivered via private GitHub repo with live test suite.",
  },
});

const BLOCKED_COUNTRIES = new Set(["ru", "by", "rus", "blr", "russia", "belarus"]);
const BLOCKED_TLD_RE = /\.(ru|by|su|xn--p1ai|xn--90ais)$/i;
const BLOCKED_LOCALE_RE = /^(ru|be|by)([-_]|$)|[-_](ru|by)$/i;
const BLOCKED_ORG_RE =
  /(?:^|[\s.,\-_/()])(russia|russian|belarus|belarusian)(?:$|[\s.,\-_/()])|[a-z0-9-]+\.(ru|by|su|xn--p1ai|xn--90ais)(?:$|[\s.,\-_/()])/i;

/**
 * Strict 0% Russia / 0% Belarus gate.
 * Note: Country code "BE" is Belgium (ALLOWED); language/locale "be" or "be-BY" is Belarusian (BLOCKED).
 */
export function assertCompliantBuyer({
  buyerOrg = "",
  buyerCountry = "",
  buyerLocale = "",
  buyerEmail = "",
  buyerDomain = "",
} = {}) {
  const org = String(buyerOrg).trim();
  if (org && BLOCKED_ORG_RE.test(org)) {
    throw new Error(`COMPLIANCE_BLOCKED: Organization '${buyerOrg}' is not permitted (0% RU/BY policy).`);
  }

  const c = String(buyerCountry).trim().toLowerCase();
  if (c && BLOCKED_COUNTRIES.has(c)) {
    throw new Error(`COMPLIANCE_BLOCKED: Country '${buyerCountry}' is not permitted (0% RU/BY policy).`);
  }

  const loc = String(buyerLocale).trim().toLowerCase();
  if (loc && BLOCKED_LOCALE_RE.test(loc)) {
    throw new Error(`COMPLIANCE_BLOCKED: Locale '${buyerLocale}' is not permitted (0% RU/BY policy).`);
  }

  const email = String(buyerEmail).trim().toLowerCase();
  if (email.includes("@")) {
    const emailHost = (email.split("@").pop() || "").replace(/\.+$/, "");
    if (BLOCKED_TLD_RE.test(emailHost)) {
      throw new Error(`COMPLIANCE_BLOCKED: Email domain '${emailHost}' is not permitted (0% RU/BY policy).`);
    }
  }

  const dom = String(buyerDomain)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .split(":")[0]
    .replace(/\.+$/, "");
  if (dom && BLOCKED_TLD_RE.test(dom)) {
    throw new Error(`COMPLIANCE_BLOCKED: Domain '${dom}' is not permitted (0% RU/BY policy).`);
  }
}

export function usdToAtomicUsdc(usd) {
  const num = Number(usd);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error(`Invalid USD amount: ${usd}`);
  }
  return BigInt(Math.round(num * 1_000_000));
}

export function atomicUsdcToString(atomic) {
  const bi = BigInt(atomic);
  const whole = bi / 1_000_000n;
  const frac = (bi % 1_000_000n).toString().padStart(6, "0");
  return `${whole}.${frac}`;
}
