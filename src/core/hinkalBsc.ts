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
  allowanceStorageOffset: number | null;
  balanceStorageOffset: number | null;
  isVyper: boolean;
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
  let lastErr: unknown = new Error(`All RPC endpoints failed for ${method}`);
  for (const rpcUrl of rpcs) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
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
        const json = (await res.json()) as { result?: string; error?: { message?: string } };
        if (json.error) {
          throw new Error(json.error.message ?? 'JSON-RPC error');
        }
        if (typeof json.result !== 'string') {
          throw new Error(`Unexpected RPC result type for ${method}`);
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
  return address.toLowerCase().replace(/^0x/, '').padStart(64, '0');
}

function encodeUint256Arg(value: bigint): string {
  return value.toString(16).padStart(64, '0');
}

function decodeAddress(hex: string): string {
  const clean = hex.replace(/^0x/, '');
  if (clean.length < 64) return '0x0000000000000000000000000000000000000000';
  return '0x' + clean.slice(24, 64);
}

function decodeUint256(hex: string): bigint {
  if (!hex || hex === '0x') return 0n;
  return BigInt(hex);
}

function decodeAddressArray(hex: string): string[] {
  const clean = hex.replace(/^0x/, '');
  if (clean.length < 128) return [];
  const offsetBytes = Number(BigInt('0x' + clean.slice(0, 64)));
  const lenPos = offsetBytes * 2;
  const count = Number(BigInt('0x' + clean.slice(lenPos, lenPos + 64)));
  const items: string[] = [];
  for (let i = 0; i < count; i++) {
    const start = lenPos + 64 + i * 64;
    const word = clean.slice(start, start + 64);
    if (word.length === 64) {
      items.push('0x' + word.slice(24, 64));
    }
  }
  return items;
}

export function formatUnits(value: bigint, decimals = 18, precision = 4): string {
  const neg = value < 0n;
  const abs = neg ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const frac = (abs % base).toString().padStart(decimals, '0').slice(0, precision).replace(/0+$/, '');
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
    const tokens: HinkalTokenEntry[] = data.map((t) => ({
      chainId: Number(t.chainId ?? 56),
      symbol: String(t.symbol ?? ''),
      name: String(t.name ?? ''),
      address: String(t.erc20TokenAddress ?? ''),
      decimals: Number(t.decimals ?? 18),
      wrappedAddress: t.wrappedErc20TokenAddress ? String(t.wrappedErc20TokenAddress) : null,
      allowanceStorageOffset: t.allowanceStorageOffset != null ? Number(t.allowanceStorageOffset) : null,
      balanceStorageOffset: t.balanceStorageOffset != null ? Number(t.balanceStorageOffset) : null,
      isVyper: Boolean(t.isVyper),
    }));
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

    const chainId = parseInt(chainIdRes.result, 16);
    const blockNumber = parseInt(blockRes.result, 16);
    const gasPriceWei = decodeUint256(gasRes.result);

    // Fetch bytecodes for all 10 official Hinkal contracts in parallel
    const entries = Object.entries(baseContracts);
    const bytecodeResults = await Promise.all(
      entries.map(async ([key, info]) => {
        const res = await rpcCallWithFallback('eth_getCode', [info.address, 'latest'], [chainIdRes.rpcUrl, ...rpcs], timeoutMs);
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
      rpcCallWithFallback('eth_call', [{ to, data }, 'latest'], [chainIdRes.rpcUrl, ...rpcs], timeoutMs);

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
      rpcCallWithFallback('eth_getBalance', [hinkalAddr, 'latest'], [chainIdRes.rpcUrl, ...rpcs], timeoutMs),
    ]);

    const p2Addr = decodeAddress(p2Res.result);
    const p4Addr = decodeAddress(p4Res.result);
    const [p2CodeRes, p4CodeRes, ...erc20BalRes] = await Promise.all([
      rpcCallWithFallback('eth_getCode', [p2Addr, 'latest'], [chainIdRes.rpcUrl, ...rpcs], timeoutMs),
      rpcCallWithFallback('eth_getCode', [p4Addr, 'latest'], [chainIdRes.rpcUrl, ...rpcs], timeoutMs),
      ...TRACKED_POOL_TOKENS.slice(1).map((t) =>
        ethCall(t.address, sel.balanceOf + encodeAddressArg(hinkalAddr)),
      ),
    ]);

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
