/**
 * Sovereign Zero-KYC Direct-USDC B2B Invoice Generator.
 * Generates EIP-681 Base/Arbitrum/Polygon USDC payment URIs and Solana Pay USDC URIs
 * with deterministic micro-penny reconciliation (zero gas, 0.00% platform fee, zero custody).
 */

import {
  EVM_CHAINS,
  SKU_CATALOG,
  SOLANA_MAINNET,
  SPLEY_WALLETS,
  assertCompliantBuyer,
  atomicUsdcToString,
  usdToAtomicUsdc,
} from "./config.mjs";

/**
 * Deterministic 1..9999 micro-penny reconciliation tag ($0.000001 - $0.009999)
 * using Web-Crypto-free FNV-1a 32-bit hash (pure JS, zero Node imports, works in CF Workers).
 */
export function deriveMicroPennyTag(orderRef) {
  const s = String(orderRef || "");
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return BigInt((h % 9999) + 1);
}

export function buildEip681Uri({ chain = "base", recipient, atomicAmount }) {
  const cfg = EVM_CHAINS[chain];
  if (!cfg) throw new Error(`Unsupported EVM chain: ${chain}`);
  return `ethereum:${cfg.usdcContract}@${cfg.chainId}/transfer?address=${recipient}&uint256=${BigInt(atomicAmount).toString()}`;
}

export function buildSolanaPayUri({ recipient, atomicAmount, label, message, memo }) {
  const amountStr = atomicUsdcToString(atomicAmount).replace(/0+$/, "").replace(/\.$/, "");
  const params = new URLSearchParams({
    amount: amountStr,
    "spl-token": SOLANA_MAINNET.usdcMint,
    label: label || "SpleyLabs",
    message: message || "SpleyLabs Direct USDC Invoice",
  });
  if (memo) params.set("memo", memo);
  return `solana:${recipient}?${params.toString()}`;
}

export function createInvoice({
  sku,
  customAmountUsd,
  description,
  buyerOrg = "Independent Buyer",
  buyerCountry = "",
  buyerLocale = "",
  buyerEmail = "",
  buyerDomain = "",
  evmChain = "base",
  orderRef,
  reconcileMicroPenny = true,
  issuedAt = new Date().toISOString(),
} = {}) {
  assertCompliantBuyer({ buyerOrg, buyerCountry, buyerLocale, buyerEmail, buyerDomain });

  let baseUsd;
  let title;
  let deliverable;
  if (sku) {
    const item = SKU_CATALOG[sku];
    if (!item) throw new Error(`Unknown SKU '${sku}'. Available: ${Object.keys(SKU_CATALOG).join(", ")}`);
    baseUsd = customAmountUsd ?? item.amountUsd;
    title = description || item.title;
    deliverable = item.deliverable;
  } else {
    if (!customAmountUsd) throw new Error("Provide either `sku` or `customAmountUsd`.");
    baseUsd = customAmountUsd;
    title = description || "SpleyLabs Custom Data & Automation Deliverable";
    deliverable = description || "Custom deliverable per statement of work.";
  }

  const ref = orderRef || `SPL-${issuedAt.slice(0, 10).replace(/-/g, "")}-${Math.floor(Math.random() * 900000 + 100000)}`;
  const baseAtomic = usdToAtomicUsdc(baseUsd);
  const microTag = reconcileMicroPenny ? deriveMicroPennyTag(ref) : 0n;
  const totalAtomic = baseAtomic + microTag;
  const totalUsdc = atomicUsdcToString(totalAtomic);

  const evmCfg = EVM_CHAINS[evmChain];
  if (!evmCfg) throw new Error(`Unsupported EVM chain: ${evmChain}`);

  const eip681Uri = buildEip681Uri({
    chain: evmChain,
    recipient: SPLEY_WALLETS.evm,
    atomicAmount: totalAtomic,
  });

  const solanaPayUri = buildSolanaPayUri({
    recipient: SPLEY_WALLETS.solana,
    atomicAmount: totalAtomic,
    label: "SpleyLabs",
    message: `${ref}: ${title}`.slice(0, 120),
    memo: ref,
  });

  return {
    invoiceId: ref,
    issuedAt,
    platformFeePct: 0,
    kycRequired: false,
    custody: "self-custody-direct",
    sku: sku || "custom",
    title,
    deliverable,
    buyer: {
      org: buyerOrg,
      country: buyerCountry || null,
      email: buyerEmail || null,
    },
    pricing: {
      baseUsd: Number(baseUsd),
      reconciliationMicroUsdc: atomicUsdcToString(microTag),
      exactAmountUsdc: totalUsdc,
      exactAmountAtomic: totalAtomic.toString(),
    },
    paymentRails: {
      evm: {
        network: evmCfg.name,
        chainKey: evmChain,
        chainId: evmCfg.chainId,
        tokenSymbol: "USDC",
        tokenContract: evmCfg.usdcContract,
        recipient: SPLEY_WALLETS.evm,
        eip681Uri,
      },
      solana: {
        network: SOLANA_MAINNET.name,
        chainKey: "solana",
        tokenSymbol: "USDC",
        tokenMint: SOLANA_MAINNET.usdcMint,
        recipient: SPLEY_WALLETS.solana,
        memo: ref,
        solanaPayUri,
      },
    },
  };
}

export function renderInvoiceMarkdown(inv) {
  return [
    `# SpleyLabs Direct-USDC Invoice — \`${inv.invoiceId}\``,
    "",
    `- **Issued:** ${inv.issuedAt}`,
    `- **Buyer:** ${inv.buyer.org}${inv.buyer.country ? ` (${inv.buyer.country})` : ""}`,
    `- **Item (\`${inv.sku}\`):** ${inv.title}`,
    `- **Deliverable:** ${inv.deliverable}`,
    `- **Exact Amount Due:** **\`${inv.pricing.exactAmountUsdc} USDC\`** (\`${inv.pricing.exactAmountAtomic}\` atomic units; includes \`+${inv.pricing.reconciliationMicroUsdc}\` unique reconciliation tag)`,
    `- **Platform Fee / KYC:** \`0.00%\` fee, zero KYC, direct self-custody settlement`,
    "",
    `## Option A — ${inv.paymentRails.evm.network} (USDC ERC-20)`,
    `- **Recipient:** \`${inv.paymentRails.evm.recipient}\``,
    `- **Token Contract:** \`${inv.paymentRails.evm.tokenContract}\` (Chain ID \`${inv.paymentRails.evm.chainId}\`)`,
    `- **EIP-681 URI:** \`${inv.paymentRails.evm.eip681Uri}\``,
    "",
    `## Option B — ${inv.paymentRails.solana.network} (USDC SPL)`,
    `- **Recipient:** \`${inv.paymentRails.solana.recipient}\``,
    `- **Token Mint:** \`${inv.paymentRails.solana.tokenMint}\``,
    `- **Memo:** \`${inv.paymentRails.solana.memo}\``,
    `- **Solana Pay URI:** \`${inv.paymentRails.solana.solanaPayUri}\``,
    "",
    `## Instant Verification`,
    `After sending, submit your tx hash/signature to verify settlement in seconds:`,
    "```bash",
    `node src/cli.mjs verify --chain ${inv.paymentRails.evm.chainKey} --tx <0xTxHash> --min-usdc ${inv.pricing.exactAmountUsdc}`,
    `node src/cli.mjs verify --chain solana --tx <SolanaSig> --min-usdc ${inv.pricing.exactAmountUsdc}`,
    "```",
  ].join("\n");
}
