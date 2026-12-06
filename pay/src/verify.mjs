/**
 * Live On-Chain USDC Settlement Verifier (Base, Arbitrum, Polygon, Solana Mainnet).
 * Zero dependencies, zero API keys, zero node:* imports (Node 24 / Deno / CF Workers portable).
 * Hardened against:
 *   - Fake USDC contract/mint spoofing
 *   - EVM self-transfers / round-trip swap outflows (strict net inflows - outflows)
 *   - Solana closed-ATA drains (union over preTokenBalances & postTokenBalances)
 *   - Historical pre-invoice tx replay (minBlockTimeSec + ReplayGuard)
 *   - Missing/spoofed Solana Pay invoice memos (expectedMemo across spl-memo v1/v2 & innerInstructions)
 */

import {
  ERC20_TRANSFER_TOPIC,
  EVM_CHAINS,
  SOLANA_MAINNET,
  SPLEY_WALLETS,
  atomicUsdcToString,
} from "./config.mjs";

const EVM_TX_RE = /^0x[0-9a-fA-F]{64}$/;
const EVM_ADDR_RE = /^0x[0-9a-fA-F]{40}$/;
const EVM_UINT256_DATA_RE = /^0x[0-9a-fA-F]{64}$/;
const SOL_SIG_RE = /^[1-9A-HJ-NP-Za-km-z]{64,90}$/;
const SOL_ADDR_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

const SPL_MEMO_PROGRAM_IDS = new Set([
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr", // SPL Memo v2
  "Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo", // SPL Memo v1
]);

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_MAP = new Map([...BASE58_ALPHABET].map((ch, idx) => [ch, BigInt(idx)]));

function decodeBase58Utf8(str) {
  if (typeof str !== "string" || !str.length) return null;
  let num = 0n;
  for (const ch of str) {
    const v = BASE58_MAP.get(ch);
    if (v === undefined) return null;
    num = num * 58n + v;
  }
  const bytes = [];
  while (num > 0n) {
    bytes.push(Number(num & 0xffn));
    num >>= 8n;
  }
  for (const ch of str) {
    if (ch === "1") bytes.push(0);
    else break;
  }
  bytes.reverse();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return null;
  }
}

async function jsonRpcWithFailover(
  rpcUrls,
  method,
  params,
  { fetchImpl = fetch, timeoutMs = 12000, requireNonNull = false } = {}
) {
  let lastErr = null;
  const backoffs = [450, 1100, 2200];
  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    let sawNull = false;
    let nullRpc = null;
    for (const url of rpcUrls) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetchImpl(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
          signal: controller.signal,
        });
        if (!res.ok) {
          lastErr = new Error(`RPC ${url} HTTP ${res.status}`);
          continue;
        }
        const data = await res.json();
        if (data.error) {
          lastErr = new Error(`RPC ${url} error ${data.error.code}: ${data.error.message}`);
          continue;
        }
        if (data.result === null && requireNonNull) {
          sawNull = true;
          nullRpc = url;
          continue;
        }
        return { result: data.result, rpcUrl: url };
      } catch (err) {
        lastErr = err;
      } finally {
        clearTimeout(timer);
      }
    }
    if (sawNull && attempt === backoffs.length) {
      return { result: null, rpcUrl: nullRpc };
    }
    if (attempt < backoffs.length) {
      await new Promise((r) => setTimeout(r, backoffs[attempt]));
    }
  }
  throw lastErr || new Error(`All RPCs failed for ${method}`);
}

function padAddressTopic(addr) {
  return "0x" + addr.toLowerCase().replace(/^0x/, "").padStart(64, "0");
}

function unpadAddressTopic(topic) {
  if (typeof topic !== "string" || topic.length !== 66) return null;
  return "0x" + topic.slice(26).toLowerCase();
}

/**
 * Verifies an EVM ERC-20 USDC Transfer on Base / Arbitrum / Polygon mainnet.
 * Computes STRICT NET accounting: sum(to == recipient) - sum(from == recipient).
 */
export async function verifyEvmUsdcPayment({
  txHash,
  chain = "base",
  expectedRecipient = SPLEY_WALLETS.evm,
  minAmountAtomic = 1n,
  minConfirmations,
  minBlockTimeSec = null,
  rpcUrls,
  fetchImpl = fetch,
  replayGuard = null,
  invoiceId = null,
} = {}) {
  const cfg = EVM_CHAINS[chain];
  if (!cfg) return { verified: false, reason: `UNSUPPORTED_CHAIN:${chain}` };
  if (!EVM_TX_RE.test(String(txHash || ""))) {
    return { verified: false, reason: "INVALID_EVM_TX_HASH" };
  }
  if (!EVM_ADDR_RE.test(String(expectedRecipient || ""))) {
    return { verified: false, reason: "INVALID_RECIPIENT_ADDRESS" };
  }

  const expectedMin = BigInt(minAmountAtomic);
  const reqConfs = minConfirmations ?? cfg.minConfirmations;
  const urls = rpcUrls || cfg.rpcUrls;
  const txKey = `${chain}:${txHash.toLowerCase()}`;

  if (replayGuard && replayGuard.has(txKey)) {
    return { verified: false, reason: "REPLAY_TX_ALREADY_SETTLED", txKey };
  }

  const [{ result: receipt, rpcUrl }, { result: latestHex }] = await Promise.all([
    jsonRpcWithFailover(urls, "eth_getTransactionReceipt", [txHash], { fetchImpl, requireNonNull: true }),
    jsonRpcWithFailover(urls, "eth_blockNumber", [], { fetchImpl }),
  ]);

  if (!receipt) {
    return { verified: false, reason: "TX_NOT_FOUND_OR_PENDING", chain, txHash };
  }
  if (receipt.status !== "0x1") {
    return { verified: false, reason: "TX_REVERTED", chain, txHash, status: receipt.status };
  }

  const txBlock = parseInt(receipt.blockNumber, 16);
  const latestBlock = parseInt(latestHex, 16);
  const confirmations =
    Number.isFinite(latestBlock) && Number.isFinite(txBlock)
      ? Math.max(0, latestBlock - txBlock + 1)
      : 0;

  if (confirmations < reqConfs) {
    return {
      verified: false,
      reason: "INSUFFICIENT_CONFIRMATIONS",
      chain,
      txHash,
      confirmations,
      requiredConfirmations: reqConfs,
    };
  }

  let blockTimestamp = null;
  if (minBlockTimeSec !== null && minBlockTimeSec !== undefined) {
    const { result: blockObj } = await jsonRpcWithFailover(
      urls,
      "eth_getBlockByNumber",
      [receipt.blockNumber, false],
      { fetchImpl, requireNonNull: true }
    );
    if (!blockObj || !blockObj.timestamp) {
      return { verified: false, reason: "BLOCK_TIMESTAMP_UNAVAILABLE", chain, txHash };
    }
    blockTimestamp = parseInt(blockObj.timestamp, 16);
    if (!Number.isFinite(blockTimestamp) || blockTimestamp < Number(minBlockTimeSec)) {
      return {
        verified: false,
        reason: "TX_BEFORE_INVOICE_TIME",
        chain,
        txHash,
        blockTimestamp,
        minBlockTimeSec: Number(minBlockTimeSec),
      };
    }
  }

  const canonicalUsdc = cfg.usdcContract.toLowerCase();
  const targetTopic = padAddressTopic(expectedRecipient);
  let grossInflow = 0n;
  let grossOutflow = 0n;
  const senders = new Set();
  let inflowCount = 0;

  for (const log of receipt.logs || []) {
    if (!log || !log.address || !Array.isArray(log.topics) || log.topics.length !== 3) continue;
    if (log.address.toLowerCase() !== canonicalUsdc) continue;
    if (log.topics[0].toLowerCase() !== ERC20_TRANSFER_TOPIC) continue;
    if (typeof log.data !== "string" || !EVM_UINT256_DATA_RE.test(log.data)) continue;

    const fromTopic = log.topics[1].toLowerCase();
    const toTopic = log.topics[2].toLowerCase();
    const amt = BigInt(log.data);
    if (amt <= 0n) continue;

    if (toTopic === targetTopic) {
      grossInflow += amt;
      inflowCount += 1;
      const sender = unpadAddressTopic(fromTopic);
      if (sender) senders.add(sender);
    }
    if (fromTopic === targetTopic) {
      grossOutflow += amt;
    }
  }

  if (inflowCount === 0) {
    return {
      verified: false,
      reason: "NO_CANONICAL_USDC_TRANSFER_TO_RECIPIENT",
      chain,
      txHash,
      canonicalUsdc: cfg.usdcContract,
      expectedRecipient,
    };
  }

  const netReceived = grossInflow - grossOutflow;
  if (netReceived <= 0n) {
    return {
      verified: false,
      reason: "NET_CREDIT_NON_POSITIVE",
      chain,
      txHash,
      grossInflowAtomic: grossInflow.toString(),
      grossOutflowAtomic: grossOutflow.toString(),
      netReceivedAtomic: netReceived.toString(),
    };
  }

  if (netReceived < expectedMin) {
    return {
      verified: false,
      reason: "UNDERPAID",
      chain,
      txHash,
      receivedAtomic: netReceived.toString(),
      receivedUsdc: atomicUsdcToString(netReceived),
      expectedAtomic: expectedMin.toString(),
      expectedUsdc: atomicUsdcToString(expectedMin),
    };
  }

  if (replayGuard) {
    replayGuard.record(txKey, {
      invoiceId,
      receivedAtomic: netReceived.toString(),
      settledAt: new Date().toISOString(),
    });
  }

  return {
    verified: true,
    reason: "SETTLED_ONCHAIN",
    chain,
    chainId: cfg.chainId,
    txHash,
    blockNumber: txBlock,
    blockTimestamp,
    confirmations,
    rpcUrl,
    explorerUrl: `${cfg.explorerTx}${txHash}`,
    tokenContract: cfg.usdcContract,
    recipient: expectedRecipient,
    senders: [...senders],
    matchingTransfers: inflowCount,
    grossInflowAtomic: grossInflow.toString(),
    grossOutflowAtomic: grossOutflow.toString(),
    receivedAtomic: netReceived.toString(),
    receivedUsdc: atomicUsdcToString(netReceived),
    expectedAtomic: expectedMin.toString(),
  };
}

function extractSolanaMemos(tx) {
  const memos = [];
  const collect = (ixList) => {
    for (const ix of ixList || []) {
      const isMemo =
        ix?.program === "spl-memo" ||
        SPL_MEMO_PROGRAM_IDS.has(String(ix?.programId || ""));
      if (!isMemo) continue;
      if (typeof ix.parsed === "string") {
        memos.push(ix.parsed);
      } else if (typeof ix.data === "string") {
        const decoded = decodeBase58Utf8(ix.data);
        if (decoded !== null) memos.push(decoded);
      }
    }
  };
  collect(tx?.transaction?.message?.instructions);
  for (const inner of tx?.meta?.innerInstructions || []) {
    collect(inner?.instructions);
  }
  return memos;
}

/**
 * Verifies a finalized Solana Mainnet SPL USDC transfer via exact net token balance delta
 * across the UNION of preTokenBalances and postTokenBalances (catching closed-ATA drains),
 * plus optional minBlockTimeSec and expectedMemo checks.
 */
export async function verifySolanaUsdcPayment({
  signature,
  expectedOwner = SPLEY_WALLETS.solana,
  minAmountAtomic = 1n,
  minBlockTimeSec = null,
  expectedMemo = null,
  rpcUrls = SOLANA_MAINNET.rpcUrls,
  fetchImpl = fetch,
  replayGuard = null,
  invoiceId = null,
} = {}) {
  if (!SOL_SIG_RE.test(String(signature || ""))) {
    return { verified: false, reason: "INVALID_SOLANA_SIGNATURE" };
  }
  if (!SOL_ADDR_RE.test(String(expectedOwner || ""))) {
    return { verified: false, reason: "INVALID_SOLANA_OWNER" };
  }

  const expectedMin = BigInt(minAmountAtomic);
  const txKey = `solana:${signature}`;
  if (replayGuard && replayGuard.has(txKey)) {
    return { verified: false, reason: "REPLAY_TX_ALREADY_SETTLED", txKey };
  }

  const { result: tx, rpcUrl } = await jsonRpcWithFailover(
    rpcUrls,
    "getTransaction",
    [
      signature,
      {
        encoding: "jsonParsed",
        commitment: "finalized",
        maxSupportedTransactionVersion: 0,
      },
    ],
    { fetchImpl, requireNonNull: true }
  );

  if (!tx) {
    return { verified: false, reason: "TX_NOT_FOUND_OR_NOT_FINALIZED", chain: "solana", signature };
  }
  if (!tx.meta || tx.meta.err !== null) {
    return { verified: false, reason: "TX_FAILED", chain: "solana", signature, err: tx.meta?.err };
  }

  if (minBlockTimeSec !== null && minBlockTimeSec !== undefined) {
    if (!Number.isFinite(tx.blockTime) || tx.blockTime < Number(minBlockTimeSec)) {
      return {
        verified: false,
        reason: "TX_BEFORE_INVOICE_TIME",
        chain: "solana",
        signature,
        blockTime: tx.blockTime ?? null,
        minBlockTimeSec: Number(minBlockTimeSec),
      };
    }
  }

  const preMap = new Map();
  for (const b of tx.meta.preTokenBalances || []) {
    if (b.mint === SOLANA_MAINNET.usdcMint && b.owner === expectedOwner) {
      preMap.set(b.accountIndex, BigInt(b.uiTokenAmount?.amount || "0"));
    }
  }

  const postMap = new Map();
  for (const b of tx.meta.postTokenBalances || []) {
    if (b.mint === SOLANA_MAINNET.usdcMint && b.owner === expectedOwner) {
      postMap.set(b.accountIndex, BigInt(b.uiTokenAmount?.amount || "0"));
    }
  }

  const allAccountIndices = new Set([...preMap.keys(), ...postMap.keys()]);
  let netDelta = 0n;
  for (const idx of allAccountIndices) {
    const preAmt = preMap.get(idx) ?? 0n;
    const postAmt = postMap.get(idx) ?? 0n;
    netDelta += postAmt - preAmt;
  }

  const memos = extractSolanaMemos(tx);

  if (allAccountIndices.size === 0 || netDelta <= 0n) {
    return {
      verified: false,
      reason: "NO_CANONICAL_USDC_CREDIT_TO_OWNER",
      chain: "solana",
      signature,
      usdcMint: SOLANA_MAINNET.usdcMint,
      expectedOwner,
      netDeltaAtomic: netDelta.toString(),
    };
  }

  if (expectedMemo !== null && expectedMemo !== undefined && String(expectedMemo).length > 0) {
    const want = String(expectedMemo);
    const matched = memos.some((m) => m === want || m.includes(want));
    if (!matched) {
      return {
        verified: false,
        reason: "MEMO_MISMATCH",
        chain: "solana",
        signature,
        expectedMemo: want,
        foundMemos: memos,
      };
    }
  }

  if (netDelta < expectedMin) {
    return {
      verified: false,
      reason: "UNDERPAID",
      chain: "solana",
      signature,
      receivedAtomic: netDelta.toString(),
      receivedUsdc: atomicUsdcToString(netDelta),
      expectedAtomic: expectedMin.toString(),
      expectedUsdc: atomicUsdcToString(expectedMin),
    };
  }

  if (replayGuard) {
    replayGuard.record(txKey, {
      invoiceId,
      receivedAtomic: netDelta.toString(),
      settledAt: new Date().toISOString(),
    });
  }

  return {
    verified: true,
    reason: "SETTLED_FINALIZED_ONCHAIN",
    chain: "solana",
    signature,
    slot: tx.slot,
    blockTime: tx.blockTime,
    rpcUrl,
    explorerUrl: `${SOLANA_MAINNET.explorerTx}${signature}`,
    usdcMint: SOLANA_MAINNET.usdcMint,
    recipient: expectedOwner,
    receivedAtomic: netDelta.toString(),
    receivedUsdc: atomicUsdcToString(netDelta),
    expectedAtomic: expectedMin.toString(),
    memos,
  };
}

export class InMemoryReplayGuard {
  constructor() {
    this.settled = new Map();
  }
  has(txKey) {
    return this.settled.has(txKey);
  }
  record(txKey, meta) {
    this.settled.set(txKey, meta);
  }
}
