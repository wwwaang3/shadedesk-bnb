import snapshot from '../data/hinkalBscSnapshot.json' with { type: 'json' };

export const BSC_CHAIN_ID = 56;
export const BSC_RPCS = [
  'https://bsc-dataseed.binance.org',
  'https://bsc-rpc.publicnode.com',
] as const;

export const HINKAL_TOKEN_API_URL = snapshot.tokenApiUrl;

// Exact keccak256 4-byte selectors verified against @hinkal/common@0.4.2 ABIs
const SELECTORS = {
  getRootHash: '0x80759f1f',          // getRootHash()
  m_index: '0xf46732c7',              // m_index()
  hinkalHelper: '0x9671084a',         // hinkalHelper()
  poseidon2: '0xca5ee4b2',            // poseidon2()
  poseidon4: '0xa81a2688',            // poseidon4()
  owner: '0x8da5cb5b',                // owner()
  getRelayStore: '0x4685a705',        // getRelayStore()
  MAX_LEAVES_PD: '0xf24e6538',        // MAX_LEAVES_PD()
  calculateRelayFee: '0x43b3b98b',    // calculateRelayFee(uint256,uint256,uint256)
  vaultVersionCount: '0x6cb0318f',    // vaultVersionCount()
  balanceOf: '0x70a08231',            // balanceOf(address)
} as const;

export interface HinkalContractEntry {
  key: string;
  label: string;
  address: string;
  bytecodeBytes: number;
  verifiedLive: boolean;
}

export interface HinkalTokenEntry {
  chainId: number;
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  wrappedAddress: string | null;
  allowanceStorageOffset: number | string | null;
  balanceStorageOffset: number | string | null;
  isVyper: boolean;
}

const HEX_ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;
const HEX_BYTES_RE = /^0x([0-9a-fA-F]{2})*$/;
const HEX_QUANTITY_RE = /^0x[0-9a-fA-F]+$/;

function assertValidRpcUrl(rpcUrl: string): void {
  let parsed: URL;
  try {
    parsed = new URL(rpcUrl);
  } catch {
    throw new Error(`Invalid RPC URL: ${rpcUrl}`);
  }
  const isLocalHttp =
    parsed.protocol === 'http:' &&
    (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost');
  if (parsed.protocol !== 'https:' && !isLocalHttp) {
    throw new Error(`Refusing insecure RPC URL scheme: ${parsed.protocol}`);
  }
}

function parseHexQuantityBigInt(hex: string, label: string): bigint {
  if (typeof hex !== 'string' || !HEX_QUANTITY_RE.test(hex)) {
    throw new Error(`Invalid hex quantity for ${label}`);
  }
  return BigInt(hex);
}

function parseHexSafeInt(hex: string, label: string): number {
  const n = parseHexQuantityBigInt(hex, label);
  if (n > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error(`Hex quantity exceeds safe integer range for ${label}`);
  }
  return Number(n);
}

function isValidOffset(value: unknown): value is number | string {
  if (typeof value === 'number') return Number.isFinite(value) && Number.isInteger(value) && value >= 0;
  if (typeof value === 'string') return HEX_QUANTITY_RE.test(value) || /^\d+$/.test(value);
  return false;
}

export interface HinkalBscTelemetry {
  source: 'live-bsc-rpc' | 'snapshot-fallback';
  rpcUrl: string;
  fetchedAt: string;
  chainId: number;
  blockNumber: number;
  gasPriceWei: string;
  gasPriceGwei: string;
  rootHash: string;
  mIndex: string;
  owner: string;
  hinkalHelperAddress: string;
  poseidon2: { address: string; bytecodeBytes: number };
  poseidon4: { address: string; bytecodeBytes: number };
  relayStore: string[];
  maxLeavesPd: number;
  sampleRelayFee1000Units: string;
  vaultVersionCount: number;
  poolBalances: Array<{ symbol: string; address: string; balance: string }>;
  contracts: HinkalContractEntry[];
  tokenSource: 'live-hinkal-api' | 'snapshot-fallback';
  tokens: HinkalTokenEntry[];
  snapshotPackage: string;
  snapshotCapturedAt: string;
}

const CONTRACT_LABELS: Record<string, string> = {
  hinkalAddress: 'Hinkal Pool',
  hinkalHelperAddress: 'HinkalHelper',
  depositOnChainUtxosExternalActionAddress: 'DepositOnChainUTXOs',
  hinkalWrapperAddress: 'HinkalWrapper',
  emporiumAddress: 'Emporium',
  emporiumAdminAddress: 'EmporiumAdmin',
  hinkalWalletAddress: 'HinkalWallet',
  lifiExternalActionInstanceAddress: 'LiFi ExternalAction',
  timelockAddress: 'Timelock (Owner)',
  receiveVaultFactoryAddress: 'ReceiveVaultFactory',
};

const TRACKED_POOL_TOKENS = [
  { symbol: 'BNB', address: '0x0000000000000000000000000000000000000000', decimals: 18 },
  { symbol: 'USDT', address: '0x55d398326f99059fF775485246999027B3197955', decimals: 18 },
  { symbol: 'USDC', address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', decimals: 18 },
  { symbol: 'WBNB', address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c', decimals: 18 },
] as const;

export function getSnapshotRegistry(): {
  chainId: number;
  networkName: string;
  sourcePackage: string;
  capturedAt: string;
  tokenApiUrl: string;
  contracts: HinkalContractEntry[];
  tokens: HinkalTokenEntry[];
} {
  const contracts = Object.entries(snapshot.contracts).map(([key, info]) => ({
    key,
    label: CONTRACT_LABELS[key] ?? key,
    address: info.address,
    bytecodeBytes: info.bytecodeBytes,
    verifiedLive: false,
  }));
  return {
    chainId: snapshot.chainId,
    networkName: snapshot.networkName,
    sourcePackage: snapshot.sourcePackage,
    capturedAt: snapshot.capturedAt,
    tokenApiUrl: snapshot.tokenApiUrl,
    contracts,
    tokens: snapshot.tokens as HinkalTokenEntry[],
  };
}

export async function rpcCallWithFallback(
  method: string,
  params: unknown[] = [],
  rpcs: readonly string[] = BSC_RPCS,
  timeoutMs = 7000,
): Promise<{ rpcUrl: string; result: string }> {
  if (!Array.isArray(rpcs) || rpcs.length === 0) {
    throw new Error(`No RPC endpoints provided for ${method}`);
  }
  const safeTimeout = Number.isFinite(timeoutMs) && timeoutMs > 0 ? Math.min(timeoutMs, 30_000) : 7000;
  let lastErr: unknown = new Error(`All RPC endpoints failed for ${method}`);
  for (const rpcUrl of rpcs) {
    try {
      assertValidRpcUrl(rpcUrl);
    } catch (err) {
      lastErr = err;
      continue;
    }
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), safeTimeout);
      try {
        const res = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} from ${rpcUrl}`);
        }
        const json = (await res.json()) as { result?: unknown; error?: { message?: string } };
        if (json.error) {
          throw new Error(json.error.message ?? 'JSON-RPC error');
        }
        if (typeof json.result !== 'string' || !/^0x[0-9a-fA-F]*$/.test(json.result)) {
          throw new Error(`Unexpected non-hex RPC result for ${method}`);
        }
        return { rpcUrl, result: json.result };
      } catch (err) {
        lastErr = err;
      } finally {
        clearTimeout(timer);
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

function encodeAddressArg(address: string): string {
  if (!HEX_ADDRESS_RE.test(address)) {
    throw new Error(`Invalid EVM address: ${address}`);
  }
  return address.toLowerCase().slice(2).padStart(64, '0');
}

function encodeUint256Arg(value: bigint): string {
  if (value < 0n || value >= 1n << 256n) {
    throw new Error(`uint256 argument out of range: ${value.toString()}`);
  }
  return value.toString(16).padStart(64, '0');
}

function decodeAddress(hex: string): string {
  if (typeof hex !== 'string' || !/^0x[0-9a-fA-F]*$/.test(hex)) {
    return '0x0000000000000000000000000000000000000000';
  }
  const clean = hex.slice(2);
  if (clean.length < 64) return '0x0000000000000000000000000000000000000000';
  return '0x' + clean.slice(24, 64);
}

function decodeUint256(hex: string): bigint {
  if (!hex || hex === '0x') return 0n;
  if (!HEX_QUANTITY_RE.test(hex)) {
    throw new Error(`Invalid uint256 hex payload: ${hex.slice(0, 24)}`);
  }
  return BigInt(hex);
}

export function decodeAddressArray(hex: string, maxItems = 256): string[] {
  if (typeof hex !== 'string' || !/^0x[0-9a-fA-F]*$/.test(hex)) return [];
  const clean = hex.slice(2);
  if (clean.length < 128) return [];
  const offsetBig = BigInt('0x' + clean.slice(0, 64));
  const maxByteOffset = BigInt(clean.length / 2);
  if (offsetBig > maxByteOffset - 32n) return [];
  const lenPos = Number(offsetBig) * 2;
  if (lenPos + 64 > clean.length) return [];
  const countBig = BigInt('0x' + clean.slice(lenPos, lenPos + 64));
  const cap = BigInt(Math.max(0, Math.min(maxItems, 1024)));
  if (countBig > cap) return [];
  const count = Number(countBig);
  if (lenPos + 64 + count * 64 > clean.length) return [];
  const items: string[] = [];
  for (let i = 0; i < count; i++) {
    const start = lenPos + 64 + i * 64;
    const word = clean.slice(start, start + 64);
    if (!/^0{24}[0-9a-fA-F]{40}$/.test(word)) return [];
    items.push('0x' + word.slice(24, 64));
  }
  return items;
}

export function formatUnits(value: bigint, decimals = 18, precision = 4): string {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) {
    throw new Error(`Invalid decimals: ${decimals}`);
  }
  const safePrec = Number.isInteger(precision) ? Math.max(0, Math.min(precision, decimals)) : 4;
  const neg = value < 0n;
  const abs = neg ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const frac = safePrec > 0
    ? (abs % base).toString().padStart(decimals, '0').slice(0, safePrec).replace(/0+$/, '')
    : '';
  return `${neg ? '-' : ''}${whole.toString()}${frac ? '.' + frac : ''}`;
}

export function computeSelectorHint(): Record<string, string> {
  return { ...SELECTORS };
}

export async function fetchSupportedBscTokens(timeoutMs = 7000): Promise<{
  source: 'live-hinkal-api' | 'snapshot-fallback';
  tokens: HinkalTokenEntry[];
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(HINKAL_TOKEN_API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chainId: BSC_CHAIN_ID }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Hinkal token API HTTP ${res.status}`);
    const data = (await res.json()) as Array<Record<string, unknown>>;
    if (!Array.isArray(data) || data.length === 0) throw new Error('Empty token list');
    const tokens: HinkalTokenEntry[] = [];
    for (const t of data) {
      if (!t || typeof t !== 'object') continue;
      const chainId = Number(t.chainId ?? 0);
      const address = typeof t.erc20TokenAddress === 'string' ? t.erc20TokenAddress.trim() : '';
      const decimals = Number(t.decimals ?? NaN);
      const symbol = typeof t.symbol === 'string' ? t.symbol.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 32) : '';
      const name = typeof t.name === 'string' ? t.name.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 64) : '';
      if (chainId !== BSC_CHAIN_ID || !HEX_ADDRESS_RE.test(address) || !symbol) continue;
      if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) continue;
      const wrappedRaw = typeof t.wrappedErc20TokenAddress === 'string' ? t.wrappedErc20TokenAddress.trim() : '';
      tokens.push({
        chainId,
        symbol,
        name: name || symbol,
        address,
        decimals,
        wrappedAddress: HEX_ADDRESS_RE.test(wrappedRaw) ? wrappedRaw : null,
        allowanceStorageOffset: isValidOffset(t.allowanceStorageOffset) ? t.allowanceStorageOffset : null,
        balanceStorageOffset: isValidOffset(t.balanceStorageOffset) ? t.balanceStorageOffset : null,
        isVyper: Boolean(t.isVyper),
      });
    }
    if (tokens.length === 0) throw new Error('No valid BSC tokens returned');
    return { source: 'live-hinkal-api', tokens };
  } catch {
    return {
      source: 'snapshot-fallback',
      tokens: snapshot.tokens as HinkalTokenEntry[],
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveHinkalBscTelemetry(options?: {
  rpcs?: readonly string[];
  selectors?: Partial<typeof SELECTORS>;
  timeoutMs?: number;
}): Promise<HinkalBscTelemetry> {
  const rpcs = options?.rpcs ?? BSC_RPCS;
  const sel = { ...SELECTORS, ...options?.selectors };
  const timeoutMs = options?.timeoutMs ?? 7000;
  const baseContracts = snapshot.contracts;
  const hinkalAddr = baseContracts.hinkalAddress.address;
  const helperAddr = baseContracts.hinkalHelperAddress.address;
  const rvfAddr = baseContracts.receiveVaultFactoryAddress.address;

  const tokenPromise = fetchSupportedBscTokens(timeoutMs);

  try {
    const [chainIdRes, blockRes, gasRes] = await Promise.all([
      rpcCallWithFallback('eth_chainId', [], rpcs, timeoutMs),
      rpcCallWithFallback('eth_blockNumber', [], rpcs, timeoutMs),
      rpcCallWithFallback('eth_gasPrice', [], rpcs, timeoutMs),
    ]);

    const chainId = parseHexSafeInt(chainIdRes.result, 'eth_chainId');
    if (chainId !== BSC_CHAIN_ID) {
      throw new Error(`Unexpected RPC chainId ${chainId}, expected ${BSC_CHAIN_ID}`);
    }
    const blockNumber = parseHexSafeInt(blockRes.result, 'eth_blockNumber');
    if (blockNumber <= 0) {
      throw new Error(`Invalid RPC blockNumber ${blockNumber}`);
    }
    const gasPriceWei = decodeUint256(gasRes.result);
    const orderedRpcs = Array.from(new Set([chainIdRes.rpcUrl, ...rpcs]));

    // Fetch bytecodes for all 10 official Hinkal contracts in parallel
    const entries = Object.entries(baseContracts);
    const bytecodeResults = await Promise.all(
      entries.map(async ([key, info]) => {
        const res = await rpcCallWithFallback('eth_getCode', [info.address, 'latest'], orderedRpcs, timeoutMs);
        if (!HEX_BYTES_RE.test(res.result)) {
          throw new Error(`Malformed bytecode hex for ${key}`);
        }
        const bytes = res.result === '0x' ? 0 : (res.result.length - 2) / 2;
        return {
          key,
          label: CONTRACT_LABELS[key] ?? key,
          address: info.address,
          bytecodeBytes: bytes,
          verifiedLive: bytes > 0,
        };
      }),
    );

    const ethCall = (to: string, data: string) =>
      rpcCallWithFallback('eth_call', [{ to, data }, 'latest'], orderedRpcs, timeoutMs);

    const [
      rootRes,
      mIdxRes,
      ownerRes,
      p2Res,
      p4Res,
      relayRes,
      maxLeavesRes,
      feeRes,
      rvfCountRes,
      bnbBalRes,
    ] = await Promise.all([
      ethCall(hinkalAddr, sel.getRootHash),
      ethCall(hinkalAddr, sel.m_index),
      ethCall(hinkalAddr, sel.owner),
      ethCall(hinkalAddr, sel.poseidon2),
      ethCall(hinkalAddr, sel.poseidon4),
      ethCall(helperAddr, sel.getRelayStore),
      ethCall(helperAddr, sel.MAX_LEAVES_PD),
      ethCall(
        helperAddr,
        sel.calculateRelayFee +
          encodeUint256Arg(1000n * 10n ** 18n) +
          encodeUint256Arg(5n * 10n ** 17n) +
          encodeUint256Arg(30n),
      ),
      ethCall(rvfAddr, sel.vaultVersionCount),
      rpcCallWithFallback('eth_getBalance', [hinkalAddr, 'latest'], orderedRpcs, timeoutMs),
    ]);

    const p2Addr = decodeAddress(p2Res.result);
    const p4Addr = decodeAddress(p4Res.result);
    const [p2CodeRes, p4CodeRes, ...erc20BalRes] = await Promise.all([
      rpcCallWithFallback('eth_getCode', [p2Addr, 'latest'], orderedRpcs, timeoutMs),
      rpcCallWithFallback('eth_getCode', [p4Addr, 'latest'], orderedRpcs, timeoutMs),
      ...TRACKED_POOL_TOKENS.slice(1).map((t) =>
        ethCall(t.address, sel.balanceOf + encodeAddressArg(hinkalAddr)),
      ),
    ]);
    if (!HEX_BYTES_RE.test(p2CodeRes.result) || !HEX_BYTES_RE.test(p4CodeRes.result)) {
      throw new Error('Malformed Poseidon bytecode hex');
    }

    const poolBalances = [
      {
        symbol: 'BNB',
        address: TRACKED_POOL_TOKENS[0].address,
        balance: formatUnits(decodeUint256(bnbBalRes.result), 18, 6),
      },
      ...TRACKED_POOL_TOKENS.slice(1).map((t, i) => ({
        symbol: t.symbol,
        address: t.address,
        balance: formatUnits(decodeUint256(erc20BalRes[i].result), t.decimals, 6),
      })),
    ];

    const tokData = await tokenPromise;

    return {
      source: 'live-bsc-rpc',
      rpcUrl: chainIdRes.rpcUrl,
      fetchedAt: new Date().toISOString(),
      chainId,
      blockNumber,
      gasPriceWei: gasPriceWei.toString(),
      gasPriceGwei: formatUnits(gasPriceWei, 9, 4),
      rootHash: rootRes.result,
      mIndex: decodeUint256(mIdxRes.result).toString(),
      owner: decodeAddress(ownerRes.result),
      hinkalHelperAddress: helperAddr,
      poseidon2: { address: p2Addr, bytecodeBytes: p2CodeRes.result === '0x' ? 0 : (p2CodeRes.result.length - 2) / 2 },
      poseidon4: { address: p4Addr, bytecodeBytes: p4CodeRes.result === '0x' ? 0 : (p4CodeRes.result.length - 2) / 2 },
      relayStore: decodeAddressArray(relayRes.result),
      maxLeavesPd: Number(decodeUint256(maxLeavesRes.result)),
      sampleRelayFee1000Units: formatUnits(decodeUint256(feeRes.result), 18, 4),
      vaultVersionCount: Number(decodeUint256(rvfCountRes.result)),
      poolBalances,
      contracts: bytecodeResults,
      tokenSource: tokData.source,
      tokens: tokData.tokens,
      snapshotPackage: snapshot.sourcePackage,
      snapshotCapturedAt: snapshot.capturedAt,
    };
  } catch {
    const tokData = await tokenPromise;
    return {
      source: 'snapshot-fallback',
      rpcUrl: snapshot.defaultRpcUrl,
      fetchedAt: new Date().toISOString(),
      chainId: snapshot.chainId,
      blockNumber: snapshot.snapshotBlockNumber,
      gasPriceWei: snapshot.snapshotGasPriceWei,
      gasPriceGwei: formatUnits(BigInt(snapshot.snapshotGasPriceWei), 9, 4),
      rootHash: 'unavailable (offline fallback)',
      mIndex: 'unavailable (offline fallback)',
      owner: baseContracts.timelockAddress.address,
      hinkalHelperAddress: helperAddr,
      poseidon2: snapshot.poseidon2,
      poseidon4: snapshot.poseidon4,
      relayStore: [],
      maxLeavesPd: 100,
      sampleRelayFee1000Units: '3.4985',
      vaultVersionCount: 1,
      poolBalances: [],
      contracts: Object.entries(baseContracts).map(([key, info]) => ({
        key,
        label: CONTRACT_LABELS[key] ?? key,
        address: info.address,
        bytecodeBytes: info.bytecodeBytes,
        verifiedLive: false,
      })),
      tokenSource: tokData.source,
      tokens: tokData.tokens,
      snapshotPackage: snapshot.sourcePackage,
      snapshotCapturedAt: snapshot.capturedAt,
    };
  }
}
