import test from 'node:test';
import assert from 'node:assert/strict';
import { loadHinkalCommonBsc } from '../src/core/hinkalSdkBridge.mjs';
import {
  BSC_CHAIN_ID,
  computeSelectorHint,
  formatUnits,
  getSnapshotRegistry,
} from '../src/core/hinkalBsc.ts';
import {
  MAX_HINKAL_PROOFLESS_LEAVES,
  buildShieldedPayrollPlan,
  calculateHinkalRelayFee,
  computeExposureMetrics,
  createMerchantInvoice,
  parseAtomicUnits,
  formatAtomicUnits,
} from '../src/core/shieldedFlow.ts';
import {
  ALL_DISCLOSABLE_FIELDS,
  canonicalJson,
  createSelectiveDisclosure,
  generateViewingKey,
  verifyAndDecryptDisclosure,
} from '../src/core/viewingKey.ts';
import {
  DEFAULT_BSC_GUARD_POLICY,
  HINKAL_MCP_TOOLS,
  buildMcpClientConfig,
  createGuardHandler,
  evaluateMcpToolCall,
} from '../src/core/mcpGuard.ts';

const USDT_BSC = '0x55d398326f99059fF775485246999027B3197955';

// 1
test('hinkalSdkBridge loads @hinkal/common@0.4.2 with BNB Chain 56', () => {
  const sdk = loadHinkalCommonBsc();
  assert.equal(sdk.packageName, '@hinkal/common');
  assert.equal(sdk.packageVersion, '0.4.2');
  assert.equal(sdk.bnbChainId, 56);
  assert.ok(sdk.supportedChains.includes(56));
  assert.equal(Object.keys(sdk.contracts).length, 10);
});

// 2
test('snapshot registry matches @hinkal/common deploy-data-bnbMainnet exactly', () => {
  const sdk = loadHinkalCommonBsc();
  const snap = getSnapshotRegistry();
  assert.equal(snap.chainId, BSC_CHAIN_ID);
  assert.equal(snap.contracts.length, 10);
  for (const c of snap.contracts) {
    assert.equal(c.address.toLowerCase(), sdk.contracts[c.key].toLowerCase());
    assert.ok(c.bytecodeBytes > 0, `${c.key} must have non-zero bytecode`);
  }
});

// 3
test('snapshot token list contains real BSC USDT, USDC, WBNB, BNB entries', () => {
  const snap = getSnapshotRegistry();
  assert.ok(snap.tokens.length >= 40);
  const syms = new Set(snap.tokens.map((t) => t.symbol));
  for (const s of ['BNB', 'WBNB', 'USDT', 'USDC', 'FDUSD', 'DAI']) {
    assert.ok(syms.has(s), `missing ${s}`);
  }
});

// 4
test('selector map contains exact keccak256 Hinkal selectors', () => {
  const sel = computeSelectorHint();
  assert.equal(sel.getRootHash, '0x80759f1f');
  assert.equal(sel.getRelayStore, '0x4685a705');
  assert.equal(sel.calculateRelayFee, '0x43b3b98b');
  assert.equal(sel.owner, '0x8da5cb5b');
});

// 5
test('formatUnits formats 18-decimal and 9-decimal values accurately', () => {
  assert.equal(formatUnits(50_000_000n, 9, 4), '0.05');
  assert.equal(formatUnits(3_498_500_000_000_000_000n, 18, 4), '3.4985');
  assert.equal(formatUnits(0n, 18, 4), '0');
});

// 6
test('calculateHinkalRelayFee matches live BSC HinkalHelper formula', () => {
  const bal = parseAtomicUnits('1000', 18);
  const flat = parseAtomicUnits('0.5', 18);
  const fee = calculateHinkalRelayFee(bal, flat, 30n);
  assert.equal(formatAtomicUnits(fee, 18), '3.4985');
});

// 7
test('calculateHinkalRelayFee caps at balance when balance <= flatFee', () => {
  const bal = parseAtomicUnits('0.3', 18);
  const flat = parseAtomicUnits('0.5', 18);
  assert.equal(calculateHinkalRelayFee(bal, flat, 30n), bal);
});

// 8
test('buildShieldedPayrollPlan conserves inputs = outputs + relayFee', async () => {
  const plan = await buildShieldedPayrollPlan({
    tokenSymbol: 'USDT',
    tokenAddress: USDT_BSC,
    decimals: 18,
    treasuryInputUnits: '10000',
    recipients: [
      { label: 'Dev', stealthAlias: 'dev.stealth', amountUnits: 3200.5 },
      { label: 'Audit', stealthAlias: 'audit.stealth', amountUnits: 1799.5 },
    ],
    flatFeeUnits: '0.5',
    variableRateBps: 30,
  });
  assert.equal(plan.conservationOk, true);
  assert.equal(plan.noteCount, 3);
  assert.equal(plan.maxLeavesPdLimit, MAX_HINKAL_PROOFLESS_LEAVES);
  const sumOut = plan.notes.reduce((a, n) => a + BigInt(n.amountAtomic), 0n);
  assert.equal(sumOut + BigInt(plan.relayFeeAtomic), BigInt(plan.inputBalanceAtomic));
  assert.ok(/^0x[0-9a-f]{64}$/.test(plan.batchRoot));
});

// 9
test('buildShieldedPayrollPlan rejects insufficient balance and empty recipients', async () => {
  await assert.rejects(() =>
    buildShieldedPayrollPlan({
      tokenSymbol: 'USDT',
      tokenAddress: USDT_BSC,
      decimals: 18,
      treasuryInputUnits: '100',
      recipients: [{ label: 'TooBig', stealthAlias: 's', amountUnits: 150 }],
    }),
  );
  await assert.rejects(() =>
    buildShieldedPayrollPlan({
      tokenSymbol: 'USDT',
      tokenAddress: USDT_BSC,
      decimals: 18,
      treasuryInputUnits: '100',
      recipients: [],
    }),
  );
});

// 10
test('buildShieldedPayrollPlan enforces HinkalHelper MAX_LEAVES_PD = 100', async () => {
  const tooMany = Array.from({ length: 100 }, (_, i) => ({
    label: `R${i}`,
    stealthAlias: `s${i}`,
    amountUnits: 1,
  }));
  await assert.rejects(() =>
    buildShieldedPayrollPlan({
      tokenSymbol: 'USDT',
      tokenAddress: USDT_BSC,
      decimals: 18,
      treasuryInputUnits: '1000',
      recipients: tooMany,
    }),
  );
});

// 11
test('createMerchantInvoice builds valid shadedesk:// URI and fee ceiling', async () => {
  const inv = await createMerchantInvoice({
    tokenSymbol: 'USDC',
    tokenAddress: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',
    decimals: 18,
    amountUnits: '500',
    maxRelayerFeeBps: 50,
    merchantLabel: 'Demo Shop',
    memoTag: 'sku-99',
  });
  assert.equal(inv.chainId, 56);
  assert.equal(inv.netAmountFormatted, '500');
  assert.equal(inv.maxRelayerFeeFormatted, '2.5');
  assert.ok(inv.uri.startsWith('shadedesk://pay?chain=56'));
  assert.ok(/^0x[0-9a-f]{64}$/.test(inv.encryptedNoteCommitment));
  assert.ok(/^0x[0-9a-f]{64}$/.test(inv.stealthReceiptHash));
});

// 12
test('createMerchantInvoice rejects excessive relayer fee bps', async () => {
  await assert.rejects(() =>
    createMerchantInvoice({
      tokenSymbol: 'USDT',
      tokenAddress: USDT_BSC,
      decimals: 18,
      amountUnits: '100',
      maxRelayerFeeBps: 600,
      merchantLabel: 'Bad',
    }),
  );
});

// 13
test('computeExposureMetrics reports transparent heuristic reduction', () => {
  const m1 = computeExposureMetrics(1);
  const m5 = computeExposureMetrics(5);
  assert.equal(m1.methodology, 'heuristic-field-exposure');
  assert.equal(m1.publicExposureScore, 100);
  assert.ok(m5.reductionPct >= 80 && m5.reductionPct <= 95);
  assert.ok(m5.fields.some((f) => f.shieldedViaHinkal === true)); // timing remains observable!
});

// 14
test('canonicalJson sorts keys deterministically', () => {
  assert.equal(canonicalJson({ b: 2, a: { d: 4, c: 3 } }), '{"a":{"c":3,"d":4},"b":2}');
});

// 15
test('viewingKey generates 32-byte sdk1 AES-256-GCM key', async () => {
  const vk = await generateViewingKey();
  assert.ok(vk.startsWith('sdk1:'));
  assert.ok(vk.length >= 47);
});

// 16
test('viewingKey selective disclosure round-trips and redacts unselected fields', async () => {
  const rec = {
    invoiceId: 'inv-42',
    chainId: 56,
    tokenSymbol: 'USDT',
    amount: '2400.00',
    relayerFee: '7.69',
    recipientStealth: 'stealth-abc',
    timestamp: '2026-12-19T12:00:00Z',
    memo: 'confidential salary',
    auditorLabel: 'Tax Auditor',
  };
  const { viewingKey, pkg } = await createSelectiveDisclosure(rec, ['invoiceId', 'tokenSymbol', 'amount']);
  const res = await verifyAndDecryptDisclosure(pkg, viewingKey, pkg.sha256Commitment);
  assert.equal(res.valid, true);
  assert.equal(res.commitmentMatch, true);
  assert.deepEqual(res.decryptedPayload, { amount: '2400.00', invoiceId: 'inv-42', tokenSymbol: 'USDT' });
  assert.equal(res.decryptedPayload.memo, undefined);
  assert.equal(res.decryptedPayload.recipientStealth, undefined);
});

// 17
test('viewingKey rejects tampered ciphertext, wrong commitment, and wrong key', async () => {
  const rec = {
    invoiceId: 'inv-t',
    chainId: 56,
    tokenSymbol: 'USDT',
    amount: '10',
    relayerFee: '0.5',
    recipientStealth: 'st',
    timestamp: '2026-12-19T00:00:00Z',
    memo: 'm',
    auditorLabel: 'aud',
  };
  const { viewingKey, pkg } = await createSelectiveDisclosure(rec, ALL_DISCLOSABLE_FIELDS);
  const wrongKey = await generateViewingKey();

  const badKey = await verifyAndDecryptDisclosure(pkg, wrongKey, pkg.sha256Commitment);
  assert.equal(badKey.valid, false);
  assert.equal(badKey.commitmentMatch, true);

  const badComm = await verifyAndDecryptDisclosure(pkg, viewingKey, '0x' + '11'.repeat(32));
  assert.equal(badComm.valid, false);
  assert.equal(badComm.commitmentMatch, false);

  const tampered = { ...pkg, ciphertextBase64Url: 'A' + pkg.ciphertextBase64Url.slice(1) };
  const badCipher = await verifyAndDecryptDisclosure(tampered, viewingKey, pkg.sha256Commitment);
  assert.equal(badCipher.valid, false);
  assert.equal(badCipher.commitmentMatch, false);
});

// 18
test('HINKAL_MCP_TOOLS matches full 35-tool @hinkal/mcp@0.0.8 README catalog', () => {
  assert.equal(HINKAL_MCP_TOOLS.length, 35);
  const names = new Set(HINKAL_MCP_TOOLS.map((t) => t.name));
  for (const req of ['private_send', 'private_transfer', 'private_swap', 'complete_x402_request', 'export_wallet_key', 'wallet_send', 'get_contract_addresses']) {
    assert.ok(names.has(req), `missing tool ${req}`);
  }
});

// 19
test('mcpGuard blocks export_wallet_key, unknown tools, and public wallet_send', () => {
  const keyVerdict = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'export_wallet_key', arguments: {} },
  });
  assert.equal(keyVerdict.code, 'BLOCKED_SECRET_TOOL');

  const unkVerdict = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: 'not_a_real_tool', arguments: {} },
  });
  assert.equal(unkVerdict.code, 'UNKNOWN_TOOL');

  const pubVerdict = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'wallet_send', arguments: { chainId: 56, token: 'USDT', amount: 5 } },
  });
  assert.equal(pubVerdict.code, 'PUBLIC_ACTION_BLOCKED');
});

// 20
test('mcpGuard blocks x402 public source and amounts above maxX402Amount', () => {
  const pubX402 = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'complete_x402_request', arguments: { chainId: 56, token: 'USDC', maxAmount: 1, source: 'public' } },
  });
  assert.equal(pubX402.code, 'PUBLIC_ACTION_BLOCKED');

  const capX402 = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: 'complete_x402_request', arguments: { chainId: 56, token: 'USDC', maxAmount: 12 } },
  });
  assert.equal(capX402.code, 'X402_CAP_EXCEEDED');

  const okX402 = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'complete_x402_request', arguments: { chainId: 56, token: 'USDC', maxAmount: 0.5 } },
  });
  assert.equal(okX402.allowed, true);
});

// 21
test('mcpGuard enforces allowed chains, allowed tokens, and perTxCap', () => {
  const badChain = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'private_send', arguments: { chainId: 1, token: 'USDT', amount: 20 } },
  });
  assert.equal(badChain.code, 'CHAIN_NOT_ALLOWED');

  const badTok = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: 'private_send', arguments: { chainId: 56, token: 'SHIB', amount: 20 } },
  });
  assert.equal(badTok.code, 'TOKEN_NOT_ALLOWED');

  const badCap = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'private_send', arguments: { chainId: 56, token: 'USDT', amount: 500 } },
  });
  assert.equal(badCap.code, 'PER_TX_CAP_EXCEEDED');
});

// 22
test('createGuardHandler enforces rolling 24h cap and resets after 86400s', () => {
  const t0 = 1_760_000_000_000;
  const guard = createGuardHandler({ ...DEFAULT_BSC_GUARD_POLICY, perTxCap: 400, dailyCap: 700 });
  const r1 = guard.handleRequest({
    jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'private_send', arguments: { chainId: 56, token: 'USDT', amount: 400 } },
  }, t0);
  assert.equal(r1.verdict.allowed, true);

  const r2 = guard.handleRequest({
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: 'private_transfer', arguments: { chainId: 56, token: 'USDT', amount: 350 } },
  }, t0 + 3600_000);
  assert.equal(r2.verdict.code, 'DAILY_CAP_EXCEEDED');
  assert.equal(r2.jsonRpcError.error.code, -32001);

  const r3 = guard.handleRequest({
    jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'private_transfer', arguments: { chainId: 56, token: 'USDT', amount: 350 } },
  }, t0 + 86_400_001);
  assert.equal(r3.verdict.allowed, true);
});

// 23
test('mcpGuard allows read-only info calls and sums recipients array for private_send', () => {
  const ro = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'get_contract_addresses', arguments: { chainId: 56 } },
  });
  assert.equal(ro.allowed, true);

  const batch = evaluateMcpToolCall({
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: {
      name: 'private_send',
      arguments: {
        chainId: 56,
        token: 'USDT',
        recipients: [{ to: '0x1', amount: 150 }, { to: '0x2', amount: 150 }],
      },
    },
  });
  assert.equal(batch.code, 'PER_TX_CAP_EXCEEDED');
  assert.equal(batch.amountChecked, 300);
});

// 24
test('buildMcpClientConfig emits valid JSON MCP server snippet', () => {
  const raw = buildMcpClientConfig(DEFAULT_BSC_GUARD_POLICY);
  const parsed = JSON.parse(raw);
  assert.equal(parsed.mcpServers['shadedesk-hinkal-bnb'].env.SHADEDESK_ALLOWED_CHAINS, '56');
  assert.equal(parsed.mcpServers['shadedesk-hinkal-bnb'].env.UPSTREAM_MCP_CMD, 'hinkal-mcp');
});
