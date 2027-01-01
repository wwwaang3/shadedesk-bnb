#!/usr/bin/env node
import { loadHinkalCommonBsc } from '../src/core/hinkalSdkBridge.mjs';
import {
  BSC_CHAIN_ID,
  fetchLiveHinkalBscTelemetry,
  getSnapshotRegistry,
} from '../src/core/hinkalBsc.ts';
import {
  buildShieldedPayrollPlan,
  createMerchantInvoice,
  formatAtomicUnits,
} from '../src/core/shieldedFlow.ts';
import {
  createSelectiveDisclosure,
  verifyAndDecryptDisclosure,
} from '../src/core/viewingKey.ts';
import {
  DEFAULT_BSC_GUARD_POLICY,
  HINKAL_MCP_TOOLS,
  createGuardHandler,
  evaluateMcpToolCall,
} from '../src/core/mcpGuard.ts';

function parseFlags(args, allowedFlags) {
  const allowed = new Set(allowedFlags);
  const values = {};
  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (!token.startsWith('--')) {
      throw new Error(`Unexpected positional argument: ${token}`);
    }
    const eqIdx = token.indexOf('=');
    const flag = eqIdx === -1 ? token : token.slice(0, eqIdx);
    if (!allowed.has(flag)) {
      throw new Error(`Unknown flag: ${flag}`);
    }
    if (eqIdx !== -1) {
      const val = token.slice(eqIdx + 1);
      if (val === '') throw new Error(`Missing value for flag: ${flag}`);
      values[flag] = val;
    } else {
      if (i + 1 >= args.length || args[i + 1].startsWith('--')) {
        throw new Error(`Missing value for flag: ${flag}`);
      }
      values[flag] = args[++i];
    }
  }
  return values;
}

function findTokenOrThrow(snap, symbol) {
  const needle = String(symbol).trim().toUpperCase();
  const tok = snap.tokens.find((t) => t.symbol.toUpperCase() === needle);
  if (!tok) {
    throw new Error(`Unsupported token symbol "${symbol}" on BSC (56). Run "registry" to list supported tokens.`);
  }
  return tok;
}

async function cmdRegistry() {
  const sdk = loadHinkalCommonBsc();
  const telemetry = await fetchLiveHinkalBscTelemetry();
  console.log(JSON.stringify({
    sdk: `${sdk.packageName}@${sdk.packageVersion}`,
    chainId: telemetry.chainId,
    source: telemetry.source,
    rpcUrl: telemetry.rpcUrl,
    blockNumber: telemetry.blockNumber,
    gasPriceGwei: telemetry.gasPriceGwei,
    rootHash: telemetry.rootHash,
    mIndex: telemetry.mIndex,
    owner: telemetry.owner,
    poseidon2: telemetry.poseidon2,
    poseidon4: telemetry.poseidon4,
    relayStore: telemetry.relayStore,
    maxLeavesPd: telemetry.maxLeavesPd,
    sampleRelayFee1000Units: telemetry.sampleRelayFee1000Units,
    vaultVersionCount: telemetry.vaultVersionCount,
    poolBalances: telemetry.poolBalances,
    contracts: telemetry.contracts,
    tokenSource: telemetry.tokenSource,
    tokenCount: telemetry.tokens.length,
    sampleTokens: telemetry.tokens.slice(0, 8).map((t) => `${t.symbol}:${t.address}`),
  }, null, 2));
}

async function cmdInvoice(args) {
  const flags = parseFlags(args, ['--amount', '--token', '--merchant', '--memo', '--max-fee-bps', '--ttl']);
  const amount = flags['--amount'] ?? '250';
  const symbol = flags['--token'] ?? 'USDT';
  const merchant = flags['--merchant'] ?? 'ShadeDesk Merchant';
  const memo = flags['--memo'] ?? 'order-1042';
  const maxRelayerFeeBps = flags['--max-fee-bps'] !== undefined ? Number(flags['--max-fee-bps']) : 50;
  const ttlMinutes = flags['--ttl'] !== undefined ? Number(flags['--ttl']) : 60;
  const snap = getSnapshotRegistry();
  const tok = findTokenOrThrow(snap, symbol);
  const inv = await createMerchantInvoice({
    tokenSymbol: tok.symbol,
    tokenAddress: tok.address,
    decimals: tok.decimals,
    amountUnits: amount,
    maxRelayerFeeBps,
    merchantLabel: merchant,
    memoTag: memo,
    ttlMinutes,
  });
  console.log(JSON.stringify(inv, null, 2));
}

async function cmdPayroll(args) {
  const flags = parseFlags(args, ['--input', '--token']);
  const input = flags['--input'] ?? '10000';
  const symbol = flags['--token'] ?? 'USDT';
  const snap = getSnapshotRegistry();
  const tok = findTokenOrThrow(snap, symbol);
  const plan = await buildShieldedPayrollPlan({
    tokenSymbol: tok.symbol,
    tokenAddress: tok.address,
    decimals: tok.decimals,
    treasuryInputUnits: input,
    recipients: [
      { label: 'Core Protocol Dev', stealthAlias: 'dev.hinkal.stealth', amountUnits: 3200 },
      { label: 'ZK Circuit Auditor', stealthAlias: 'audit.hinkal.stealth', amountUnits: 2400 },
      { label: 'Design Ops', stealthAlias: 'ops.hinkal.stealth', amountUnits: 1400 },
    ],
    flatFeeUnits: '0.5',
    variableRateBps: 30,
    batchLabel: 'cli-payroll',
  });
  console.log(JSON.stringify({
    ...plan,
    totalPayoutFormatted: formatAtomicUnits(BigInt(plan.totalPayoutAtomic), plan.decimals),
    relayFeeFormatted: formatAtomicUnits(BigInt(plan.relayFeeAtomic), plan.decimals),
    changeFormatted: formatAtomicUnits(BigInt(plan.changeAtomic), plan.decimals),
  }, null, 2));
}

async function cmdViewingKey() {
  const record = {
    invoiceId: '0x7c9e2a418f3b0d55e1a0c98261e4b30f129ab34c',
    chainId: 56,
    tokenSymbol: 'USDT',
    amount: '2400.00',
    relayerFee: '7.6985',
    recipientStealth: 'stealth:bsc:0x2b84...f91c',
    timestamp: new Date().toISOString(),
    memo: 'Q4 Security Audit Milestone #2',
    auditorLabel: 'External Compliance Review',
  };
  const { viewingKey, pkg } = await createSelectiveDisclosure(record, [
    'invoiceId',
    'chainId',
    'tokenSymbol',
    'amount',
    'timestamp',
    'auditorLabel',
  ]);
  const verification = await verifyAndDecryptDisclosure(pkg, viewingKey, pkg.sha256Commitment);
  console.log(JSON.stringify({ viewingKey, package: pkg, verification }, null, 2));
}

async function cmdGuardCheck(args) {
  const flags = parseFlags(args, ['--tool', '--token', '--amount', '--chain', '--source']);
  const tool = flags['--tool'] ?? 'private_send';
  const token = flags['--token'] ?? 'USDT';
  const rawAmount = flags['--amount'] ?? '150';
  const rawChain = flags['--chain'] ?? '56';
  const toolArgs = { chainId: rawChain, token };
  if (tool === 'complete_x402_request') {
    toolArgs.maxAmount = rawAmount;
    if (flags['--source'] !== undefined) toolArgs.source = flags['--source'];
  } else {
    toolArgs.amount = rawAmount;
    if (flags['--source'] !== undefined) toolArgs.source = flags['--source'];
  }
  const verdict = evaluateMcpToolCall(
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: tool, arguments: toolArgs },
    },
    DEFAULT_BSC_GUARD_POLICY,
  );
  console.log(JSON.stringify(verdict, null, 2));
  if (!verdict.allowed) process.exitCode = 2;
}

async function cmdVerify() {
  const checks = [];
  const record = (name, ok, detail) => {
    checks.push({ name, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} — ${detail}`);
  };

  // 1. Official @hinkal/common@0.4.2 SDK & BSC 56 support
  const sdk = loadHinkalCommonBsc();
  record(
    'sdk_package_bsc_supported',
    sdk.bnbChainId === BSC_CHAIN_ID && sdk.supportedChains.includes(56),
    `${sdk.packageName}@${sdk.packageVersion}, supportedChains includes ${sdk.bnbChainId}`,
  );

  // 2. Snapshot parity with @hinkal/common@0.4.2 deploy-data-bnbMainnet.json.cjs
  const snap = getSnapshotRegistry();
  const parityOk = snap.contracts.every((c) => sdk.contracts[c.key]?.toLowerCase() === c.address.toLowerCase());
  record(
    'snapshot_deploy_data_parity',
    parityOk && snap.contracts.length === 10,
    `${snap.contracts.length}/10 BSC contracts match @hinkal/common@0.4.2 exactly`,
  );

  // 3. Live BSC RPC chainId & block number
  const telemetry = await fetchLiveHinkalBscTelemetry();
  record(
    'live_bsc_rpc_chain_id',
    telemetry.source === 'live-bsc-rpc' && telemetry.chainId === 56 && telemetry.blockNumber > 0,
    `source=${telemetry.source}, rpc=${telemetry.rpcUrl}, block=${telemetry.blockNumber}, gas=${telemetry.gasPriceGwei} gwei`,
  );

  // 4. All 10 Hinkal contracts deployed bytecode live on BSC 56
  const liveCount = telemetry.contracts.filter((c) => c.verifiedLive && c.bytecodeBytes > 0).length;
  record(
    'live_hinkal_contract_bytecodes',
    liveCount === 10,
    `${liveCount}/10 contracts verified with non-empty bytecode on BSC 56`,
  );

  // 5. Hinkal pool Merkle root, owner, poseidon2/4, relayStore
  record(
    'live_hinkal_pool_state',
    /^0x[0-9a-f]{64}$/i.test(telemetry.rootHash) &&
      telemetry.poseidon2.bytecodeBytes > 0 &&
      telemetry.poseidon4.bytecodeBytes > 0 &&
      telemetry.relayStore.length >= 1,
    `root=${telemetry.rootHash.slice(0, 14)}…, relays=${telemetry.relayStore.length}, maxLeavesPD=${telemetry.maxLeavesPd}`,
  );

  // 6. Live HinkalHelper.calculateRelayFee view call
  record(
    'live_calculate_relay_fee',
    telemetry.sampleRelayFee1000Units === '3.4985',
    `calculateRelayFee(1000, flat=0.5, 30bps) = ${telemetry.sampleRelayFee1000Units}`,
  );

  // 7. Live Hinkal token API for chain 56
  record(
    'live_hinkal_bsc_token_registry',
    telemetry.tokens.length >= 40 && telemetry.tokens.some((t) => t.symbol === 'USDT'),
    `tokenSource=${telemetry.tokenSource}, count=${telemetry.tokens.length}`,
  );

  // 8. Shielded UTXO payroll conservation
  const plan = await buildShieldedPayrollPlan({
    tokenSymbol: 'USDT',
    tokenAddress: '0x55d398326f99059fF775485246999027B3197955',
    decimals: 18,
    treasuryInputUnits: '5000',
    recipients: [
      { label: 'Alice', stealthAlias: 'alice.stealth', amountUnits: 1200 },
      { label: 'Bob', stealthAlias: 'bob.stealth', amountUnits: 800 },
    ],
    flatFeeUnits: '0.5',
    variableRateBps: 30,
  });
  record(
    'utxo_payroll_conservation',
    plan.conservationOk && plan.noteCount === 3 && plan.exposureMetrics.reductionPct > 0,
    `notes=${plan.noteCount}, fee=${formatAtomicUnits(BigInt(plan.relayFeeAtomic), 18)}, exposureReduction=${plan.exposureMetrics.reductionPct}%`,
  );

  // 9. AES-256-GCM viewing key round-trip & tamper rejection
  const { viewingKey, pkg } = await createSelectiveDisclosure(
    {
      invoiceId: 'inv-verify-01',
      chainId: 56,
      tokenSymbol: 'USDT',
      amount: '100',
      relayerFee: '0.8',
      recipientStealth: 'stealth-01',
      timestamp: '2026-12-19T00:00:00Z',
      memo: 'secret internal memo',
      auditorLabel: 'Verify Auditor',
    },
    ['invoiceId', 'tokenSymbol', 'amount'],
  );
  const okDec = await verifyAndDecryptDisclosure(pkg, viewingKey, pkg.sha256Commitment);
  const badDec = await verifyAndDecryptDisclosure(
    { ...pkg, ciphertextBase64Url: pkg.ciphertextBase64Url.slice(0, -2) + 'AA' },
    viewingKey,
    pkg.sha256Commitment,
  );
  record(
    'viewing_key_aes_gcm_roundtrip',
    okDec.valid && okDec.decryptedPayload?.memo === undefined && !badDec.valid && !badDec.commitmentMatch,
    `valid=${okDec.valid}, memoRedacted=${okDec.decryptedPayload?.memo === undefined}, tamperRejected=${!badDec.valid}`,
  );

  // 10. @hinkal/mcp@0.0.8 policy firewall allow/deny checks
  const guard = createGuardHandler(DEFAULT_BSC_GUARD_POLICY);
  const allowRes = guard.handleRequest({
    jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'private_send', arguments: { chainId: 56, token: 'USDT', amount: 200 } },
  });
  const blockKey = guard.handleRequest({
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: 'export_wallet_key', arguments: {} },
  });
  const blockPublic = guard.handleRequest({
    jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'wallet_send', arguments: { chainId: 56, token: 'USDT', amount: 10 } },
  });
  record(
    'mcp_guard_firewall_policy',
    HINKAL_MCP_TOOLS.length === 35 &&
      allowRes.verdict.allowed &&
      blockKey.verdict.code === 'BLOCKED_SECRET_TOOL' &&
      blockPublic.verdict.code === 'PUBLIC_ACTION_BLOCKED',
    `catalog=${HINKAL_MCP_TOOLS.length} tools, allow=${allowRes.verdict.allowed}, keyBlock=${blockKey.verdict.code}, pubBlock=${blockPublic.verdict.code}`,
  );

  const passed = checks.filter((c) => c.ok).length;
  console.log(`\nSummary: ${passed}/${checks.length} checks passed.`);
  if (passed !== checks.length) process.exit(1);
}

const USAGE = `ShadeDesk BNB CLI (powered by @hinkal/common@0.4.2 & @hinkal/mcp@0.0.8)
Usage:
  node cli/shadedesk.mjs verify
  node cli/shadedesk.mjs registry
  node cli/shadedesk.mjs invoice [--amount 250] [--token USDT] [--merchant "Shop"] [--memo "ord-1"] [--max-fee-bps 50] [--ttl 60]
  node cli/shadedesk.mjs payroll [--input 10000] [--token USDT]
  node cli/shadedesk.mjs viewing-key
  node cli/shadedesk.mjs guard-check [--tool private_send] [--token USDT] [--amount 150] [--chain 56] [--source private]`;

const [, , subcmd = 'help', ...rest] = process.argv;
try {
  switch (subcmd) {
    case 'registry': await cmdRegistry(); break;
    case 'invoice': await cmdInvoice(rest); break;
    case 'payroll': await cmdPayroll(rest); break;
    case 'viewing-key': await cmdViewingKey(); break;
    case 'guard-check': await cmdGuardCheck(rest); break;
    case 'verify': await cmdVerify(); break;
    case 'help':
    case '--help':
    case '-h':
      console.log(USAGE);
      break;
    default:
      console.error(`Unknown command: ${subcmd}\n\n${USAGE}`);
      process.exitCode = 1;
  }
} catch (err) {
  console.error(`ShadeDesk CLI error: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
