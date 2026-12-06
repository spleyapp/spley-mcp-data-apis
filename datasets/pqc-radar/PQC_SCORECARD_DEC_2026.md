# PQC-Radar — Dec 6, 2026 Live Post-Quantum (ML-KEM) & NIST P-256 Enterprise Scorecard

> **Live Cryptographic Telemetry** | Scanned: `2026-12-06T02:19:06.843Z` | Runtime: `Node 24.21.0 / OpenSSL 3.5.8` | Zero Proxies · Zero Mock Data · **0% RU/BY Compliant**

## Why Today (Dec 6, 2026) Matters

Following the **Dec 5, 2026 Anthropic + OpenAI joint cryptography statement** accelerating Post-Quantum Cryptography (PQC) migration to **H1 2027** and **OpenSSH shifting defaults off NIST P-256 to P-384**, SpleyLabs executed a live direct cryptographic probe across **105 Tier-1 global AI, Cloud, Enterprise SaaS, Fintech & DeFi production domains** measuring 5 real surfaces:
1. **TLS 1.3 Post-Quantum Hybrid Key Exchange** (`X25519MLKEM768` / NIST FIPS 203 ML-KEM vs. classical HNDL-vulnerable `X25519`/`P-256`)
2. **X.509 Leaf & Intermediate Certificate Keys** (flagging NIST P-256 `prime256v1` & classical RSA-2048)
3. **Live DNSSEC `DS` Algorithms & CAA Records** (flagging IANA Algorithm 13 `ECDSAP256SHA256` P-256 zones)
4. **Public OIDC / JWKS Identity Signing Keys** (`ES256` P-256 vs. `RS256` / `EdDSA`)
5. **Transport Hardening** (HSTS + ALPN + median TLS handshake latency: **41ms**)

---

## Executive Findings (100% Live Measured Across 105 Domains)

| Cryptographic Metric | Live Count | Share of Top 105 |
|---|---:|---:|
| **ML-KEM Post-Quantum Hybrid KEX Active (`X25519MLKEM768`)** | **98 / 105** | **93.3%** |
| **NO ML-KEM KEX (Vulnerable to Harvest-Now-Decrypt-Later)** | **7 / 105** | **6.7%** |
| **Leaf X.509 Certificate Still Uses NIST P-256 (`prime256v1`)** | **54 / 105** | **51.4%** |
| **Intermediate Issuer Cert Uses NIST P-256 (`prime256v1`)** | **40 / 105** | **38.1%** |
| **DNSSEC Signed with Alg 13 (`ECDSAP256SHA256` P-256)** | **34 / 105** | **32.4%** |
| **DNSSEC Signed (Any Algorithm)** | **37 / 105** | **35.2%** |
| **Any P-256 Surface Exposed (Cert, KEX, DNSSEC, or JWKS)** | **73 / 105** | **69.5%** |
| **H1 2027 Migration Priority: CRITICAL (No ML-KEM)** | **7 / 105** | **6.7%** |
| **H1 2027 Migration Priority: HIGH (ML-KEM Active, P-256 Exposed)** | **66 / 105** | **62.9%** |

> **Notable domains lacking ML-KEM hybrid KEX right now:** `github.com`, `fly.io`, `npmjs.org`, `slack.com`, `okx.com`, `stripe.com`, `interactivebrokers.com`

---

## Sector Breakdown (5 Critical Enterprise Verticals)

| Sector | Audited | ML-KEM Active | No ML-KEM (HNDL Risk) | Leaf Cert P-256 | DNSSEC Alg 13 (P-256) | Avg Score |
|---|---:|---:|---:|---:|---:|---:|
| `ai_labs_agents` | 21 | **21/21 (100%)** | 0 (0%) | 11 (52.4%) | 2 | 77.4 |
| `cloud_devtools_infra` | 21 | **18/21 (85.7%)** | 3 (14.3%) | 8 (38.1%) | 3 | 69.8 |
| `enterprise_saas_auth` | 21 | **20/21 (95.2%)** | 1 (4.8%) | 10 (47.6%) | 7 | 77.4 |
| `fintech_payments_exchanges` | 21 | **18/21 (85.7%)** | 3 (14.3%) | 10 (47.6%) | 9 | 71 |
| `defi_web3_infra` | 21 | **21/21 (100%)** | 0 (0%) | 15 (71.4%) | 13 | 77.1 |

---

## Free Viral 20-Company Public Benchmark Teaser (4 Flagships per Sector)

| Company (`domain`) | Sector | Grade (Score) | TLS KEX (ML-KEM?) | Leaf Cert Key | DNSSEC | H1 2027 Priority |
|---|---|---:|---|---|---|---|
| **Hugging Face** (`huggingface.co`) | `ai_labs_agents` | **A** (85) | ✅ `X25519MLKEM768` | `RSA-2048` | ⚠️ Alg 13 (P-256) | **HIGH** |
| **Anthropic** (`anthropic.com`) | `ai_labs_agents` | **B** (75) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | Unsigned | **HIGH** |
| **OpenAI** (`openai.com`) | `ai_labs_agents` | **B** (75) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | Unsigned | **HIGH** |
| **Perplexity AI** (`perplexity.ai`) | `ai_labs_agents` | **B** (75) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | Unsigned | **HIGH** |
| **Amazon Web Services** (`aws.amazon.com`) | `cloud_devtools_infra` | **B** (80) | ✅ `X25519MLKEM768` | `RSA-2048` | Unsigned | **MODERATE** |
| **Cloudflare** (`cloudflare.com`) | `cloud_devtools_infra` | **B** (80) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | ⚠️ Alg 13 (P-256) | **HIGH** |
| **Vercel** (`vercel.com`) | `cloud_devtools_infra` | **B** (80) | ✅ `X25519MLKEM768` | `RSA-2048` | Unsigned | **MODERATE** |
| **GitHub** (`github.com`) | `cloud_devtools_infra` | **D** (30) | ❌ `X25519` | ⚠️ `EC-prime256v1` (P-256) | Unsigned | **CRITICAL** |
| **1Password** (`1password.com`) | `enterprise_saas_auth` | **B** (80) | ✅ `X25519MLKEM768` | `RSA-2048` | Unsigned | **MODERATE** |
| **Okta** (`okta.com`) | `enterprise_saas_auth` | **B** (80) | ✅ `X25519MLKEM768` | `RSA-2048` | Unsigned | **MODERATE** |
| **Infisical** (`infisical.com`) | `enterprise_saas_auth` | **B** (75) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | Unsigned | **HIGH** |
| **Shopify** (`shopify.com`) | `enterprise_saas_auth` | **B** (75) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | Unsigned | **HIGH** |
| **Kraken** (`kraken.com`) | `fintech_payments_exchanges` | **B** (80) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | ⚠️ Alg 13 (P-256) | **HIGH** |
| **PayPal** (`paypal.com`) | `fintech_payments_exchanges` | **B** (80) | ✅ `X25519MLKEM768` | `RSA-2048` | ⚠️ Alg 13 (P-256) | **HIGH** |
| **Coinbase** (`coinbase.com`) | `fintech_payments_exchanges` | **B** (75) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | Unsigned | **HIGH** |
| **Stripe** (`stripe.com`) | `fintech_payments_exchanges` | **D** (30) | ❌ `X25519` | ⚠️ `EC-prime256v1` (P-256) | Unsigned | **CRITICAL** |
| **Aave** (`aave.com`) | `defi_web3_infra` | **B** (80) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | ⚠️ Alg 13 (P-256) | **HIGH** |
| **Ethereum.org** (`ethereum.org`) | `defi_web3_infra` | **B** (80) | ✅ `X25519MLKEM768` | ⚠️ `EC-prime256v1` (P-256) | ⚠️ Alg 13 (P-256) | **HIGH** |
| **Uniswap** (`uniswap.org`) | `defi_web3_infra` | **B** (80) | ✅ `X25519MLKEM768` | `RSA-2048` | Unsigned | **MODERATE** |
| **Solana** (`solana.com`) | `defi_web3_infra` | **B** (75) | ✅ `X25519MLKEM768` | `RSA-2048` | ⚠️ Alg 13 (P-256) | **HIGH** |

---

## Enterprise Deliverables & Zero-KYC Direct USDC Access

- **Free Public Teaser (20 Iconic Companies):** `data/sample/pqc_radar_teaser_20.{json,csv}` + this live scorecard.
- **SKU `pqc-audit-pack-100` — $99 USDC (One-Time):** Full **105-domain live dataset** (`JSON`, `JSONL`, `CSV`) + **CycloneDX 1.6 CBOM** (`data/full/pqc_radar_cyclonedx_cbom_1.6.json`, 247 cryptographic assets).
- **SKU `pqc-cbom-enterprise-mo` — $199/mo USDC:** Weekly automated PQC/P-256 drift monitoring across your custom 100-domain vendor/production fleet + diff alerts + CycloneDX 1.6 CBOM snapshots.
- **SKU `pqc-custom-fleet-500` — $299 USDC:** On-demand 500-domain supplier/portfolio CBOM audit delivered within 1 hour.
- **Pay-Per-Domain x402 API (`/v1/security/pqc-audit`):** **$0.01 USDC/domain** via PayAI (Solana co-first + Base/Polygon/Arbitrum).
- **Zero-KYC Direct USDC Settlement Wallets (0.00% platform fee):**
  - **Solana USDC:** `7dhXhA8b3CPP8oZDK8kF74jPWmHnwK8ykDUNyFZecce4`
  - **Base / Polygon / Arbitrum USDC:** `0xa32816145ddB4c141E635022fE50917f3ec4b978`
