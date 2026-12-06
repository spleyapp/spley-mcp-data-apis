# AgentGuard — Dec 6, 2026 Live MCP Registry & PayAI x402 Supply-Chain Security Benchmark

> **100% Live Pre-Flight Telemetry** | Audited: `2026-12-06T02:34:50.833Z` | **106 Live Agent Endpoints & MCP Servers** | Zero Mock Data · Zero LLM Cost · **0% RU/BY Compliant**

## Market Catalyst & Problem Proof (Dec 2026)

- `NVIDIA/SkillSpector` (**28,883★**) found **26.1% of 31,132 public AI skills have security flaws & 5.2% are likely malicious**.
- `AgentAuditOffice` Report #3 found **99.1% of Base ERC-8004 agents lack working endpoints** — prompting `coinbase/agentkit#1707` (opened Dec 6, 2026) to introduce pre-flight x402 safety checks.
- Enterprise MCP/skill governance platforms (`Cycode`, `Aembit`, `Mintive`) charge **$3,000–$15,000/mo**; **AgentGuard** delivers deterministic **`CLEAR` / `HOLD` / `ABORT`** pre-flight verdicts in `<1s` at **99.8%+ gross margin**.

---

## Live Benchmark Results (106 Audited Today)

### 1. PayAI x402 Mainnet Paid Agent Endpoints (`41` Audited Live)

| Metric | Live Count | Share |
|---|---:|---:|
| **Verdict: `CLEAR` (Live HTTP 402 + Canonical USDC + Valid Payee + HTTPS)** | **35 / 41** | **85.4%** |
| **Verdict: `HOLD` (Reachable w/ Warnings, e.g., Missing `/.well-known/x402`)** | **3 / 41** | **7.3%** |
| **Verdict: `ABORT` (Dead 404/5xx/Timeout, Non-Canonical Asset, or Insecure HTTP)** | **3 / 41** | **7.3%** |
| **Confirmed Live HTTP `402 Payment Required` Response** | **38 / 41** | **92.7%** |
| **Canonical Circle USDC Contract / SPL Mint Verified** | **41 / 41** | **100%** |
| **Expose `/.well-known/x402` Discovery Manifest** | **34 / 41** | **82.9%** |
| **RU/BY Excluded at Ingest (0% RU/BY Policy)** | **9** | **0% in output** |

### 2. Official MCP Registry Servers (`65` Audited Live)

| Metric | Live Count | Share |
|---|---:|---:|
| **Verdict: `CLEAR` (Clean Static Scan + Live Reachable Remote / Verified Repo)** | **11 / 65** | **16.9%** |
| **Verdict: `HOLD` (Missing Source Repo, Unpinned Package, or Medium/High Alert)** | **49 / 65** | **75.4%** |
| **Verdict: `ABORT` (Dead Remote MCP Endpoint, Insecure HTTP, or Critical Threat)** | **5 / 65** | **7.7%** |
| **Public Source Repository Declared** | **12 / 65** | **18.5%** |
| **Public GitHub `README.md` Statically Audited** | **9 / 65** | **13.8%** |
| **Servers Flagging Static Security Alerts (`curl|sh`, Cred Paths, Bidi, Leaks)** | **0 / 65** | **0%** |

---

## Free Public 20-Item Pre-Flight Audit Teaser (10 Live x402 + 10 Official MCP Registry)

| Ecosystem | Target | Verdict | Score | Live Probe / Static Summary | Top Flags |
|---|---|---|---:|---|---|
| `payai_x402` | `47620.xyz/x/account/8iZbjedTiMYVYGE9PZBHPm7k2KeX` | **CLEAR** | 100 | solana $0.005 · HTTP 402 · Canonical USDC: ✅ | `NONE` |
| `payai_x402` | `agentgas.madebydevx.com/v1/gas` | **CLEAR** | 100 | base $0.071 · HTTP 402 · Canonical USDC: ✅ | `NONE` |
| `payai_x402` | `agentsvc.io/api/v1/proxy/dns-lookup` | **CLEAR** | 100 | base $0.002 · HTTP 402 · Canonical USDC: ✅ | `NONE` |
| `payai_x402` | `apexfaucet.xyz/api/x402/api-pass-starter` | **CLEAR** | 100 | base $0.1 · HTTP 402 · Canonical USDC: ✅ | `NONE` |
| `payai_x402` | `ysfsx-38-190-138-230.run.pinggy-free.link/api/ht` | **HOLD** | 70 | base $0 · HTTP 402 · Canonical USDC: ✅ | `INVALID_OR_ZERO_PRICE, MISSING_WELL_KNOWN_X402` |
| `payai_x402` | `ysfsx-38-190-138-230.run.pinggy-free.link/api/un` | **HOLD** | 70 | base $0 · HTTP 402 · Canonical USDC: ✅ | `INVALID_OR_ZERO_PRICE, MISSING_WELL_KNOWN_X402` |
| `payai_x402` | `hermes-price-api.pollen-roadrunner.workers.dev/v` | **HOLD** | 65 | base $0.001 · HTTP 403 · Canonical USDC: ✅ | `UNEXPECTED_PREFLIGHT_HTTP_403, MISSING_WELL_KNOWN_X402` |
| `payai_x402` | `my-paid-api-production.up.railway.app/paid` | **ABORT** | 50 | base $0.005 · HTTP 402 · Canonical USDC: ✅ | `INSECURE_HTTP_TRANSPORT, MISSING_WELL_KNOWN_X402` |
| `payai_x402` | `terminal.themonexus.com/api/v1/capex/summary` | **ABORT** | 45 | solana $0.001 · HTTP 0 · Canonical USDC: ✅ | `DEAD_OR_UNREACHABLE_HTTP_0` |
| `payai_x402` | `payai.agentstools.dev/quant/kelly` | **ABORT** | 35 | solana $0.001 · HTTP 0 · Canonical USDC: ✅ | `DEAD_OR_UNREACHABLE_HTTP_0, MISSING_WELL_KNOWN_X402` |
| `official_mcp_registry` | `ac.tandem/docs-mcp` | **CLEAR** | 100 | Repo: ✅ · Remote: HTTP 200 · Static alerts: 0 | `NONE` |
| `official_mcp_registry` | `academy.apexai/apex-ai-academy` | **CLEAR** | 100 | Repo: ✅ · Remote: HTTP 405 · Static alerts: 0 | `NONE` |
| `official_mcp_registry` | `ad.apogee/apogee` | **CLEAR** | 100 | Repo: ✅ · Remote: HTTP 405 · Static alerts: 0 | `NONE` |
| `official_mcp_registry` | `ad.getle/leads` | **CLEAR** | 100 | Repo: ✅ · Remote: HTTP 405 · Static alerts: 0 | `NONE` |
| `official_mcp_registry` | `ac.compare/air-conditioners` | **HOLD** | 78 | Repo: ❌ · Remote: HTTP 405 · Static alerts: 0 | `NO_PUBLIC_SOURCE_REPO` |
| `official_mcp_registry` | `ac.inference.sh/mcp` | **HOLD** | 78 | Repo: ❌ · Remote: HTTP 401 · Static alerts: 0 | `NO_PUBLIC_SOURCE_REPO` |
| `official_mcp_registry` | `ac.mizan/registry` | **HOLD** | 78 | Repo: ❌ · Remote: HTTP 405 · Static alerts: 0 | `NO_PUBLIC_SOURCE_REPO` |
| `official_mcp_registry` | `academy.ase/periodic-system` | **HOLD** | 78 | Repo: ❌ · Remote: HTTP 405 · Static alerts: 0 | `NO_PUBLIC_SOURCE_REPO` |
| `official_mcp_registry` | `ae.datadubai/dubai-real-estate` | **ABORT** | 55 | Repo: ✅ · Remote: HTTP 0 · Static alerts: 0 | `DEAD_REMOTE_MCP_UNREACHABLE` |
| `official_mcp_registry` | `ac.snag/snag` | **ABORT** | 33 | Repo: ❌ · Remote: HTTP 404 · Static alerts: 0 | `NO_PUBLIC_SOURCE_REPO, DEAD_REMOTE_MCP_HTTP_404` |

---

## Enterprise Access & Zero-KYC Direct USDC Settlement

- **Free Public Teaser (20 Live Audits):** `data/sample/agentguard_teaser_20.{json,csv}` + this live report.
- **SKU `agentguard-pack-100` — $199 USDC (One-Time):** Full **106-endpoint supply-chain benchmark** (`JSON`, `JSONL`, `CSV`) + full static rule findings & SHA-256 manifest.
- **SKU `agentguard-enterprise-mo` — $299/mo USDC:** Weekly automated pre-flight auditing across your organization's approved MCP servers, internal skills & x402 payment targets with `CLEAR`/`HOLD`/`ABORT` diff alerts.
- **Pay-Per-Scan x402 API (`/v1/security/agent-preflight`):** **$0.02 USDC/scan** via PayAI (Solana co-first + Base/Polygon/Arbitrum) — designed for autonomous AI wallets & Coinbase AgentKit pre-flight gates.
- **Zero-KYC Direct USDC Settlement Wallets (0.00% fee):**
  - **Solana USDC:** `7dhXhA8b3CPP8oZDK8kF74jPWmHnwK8ykDUNyFZecce4`
  - **Base / Polygon / Arbitrum USDC:** `0xa32816145ddB4c141E635022fE50917f3ec4b978`
