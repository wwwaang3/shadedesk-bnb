export interface PayoutRecipient {
  label: string;
  stealthAlias: string;
  amountUnits: number | string; // human decimal amount (e.g., 1250.5)
}

export interface ShieldedNote {
  index: number;
  kind: 'recipient' | 'change';
  label: string;
  stealthAlias: string;
  amountAtomic: string;
  amountFormatted: string;
  blindingSalt: string;
  noteCommitment: string;
  nullifierHash: string;
  encryptedMemoPreview: string;
}

export interface PayrollPlan {
  batchId: string;
  chainId: 56;
  tokenSymbol: string;
  tokenAddress: string;
  decimals: number;
  inputBalanceAtomic: string;
  totalPayoutAtomic: string;
  relayFeeAtomic: string;
  changeAtomic: string;
  conservationOk: boolean;
  noteCount: number;
  maxLeavesPdLimit: 100;
  notes: ShieldedNote[];
  batchRoot: string;
  exposureMetrics: ExposureMetrics;
}

export interface MerchantInvoicePayload {
  version: 'shadedesk-invoice-v1';
  invoiceId: string;
  chainId: 56;
  hinkalPool: string;
  tokenSymbol: string;
  tokenAddress: string;
  decimals: number;
  netAmountAtomic: string;
  netAmountFormatted: string;
  maxRelayerFeeAtomic: string;
  maxRelayerFeeFormatted: string;
  encryptedNoteCommitment: string;
  stealthReceiptHash: string;
  expiresAtIso: string;
  memoTag: string;
  uri: string;
}

export interface ExposureField {
  field: string;
  publicOnBscScan: boolean;
  shieldedViaHinkal: boolean;
  weight: number;
  note: string;
}

export interface ExposureMetrics {
  methodology: 'heuristic-field-exposure';
  publicExposureScore: number; // 0-100 (higher = more leaked)
  shieldedExposureScore: number; // 0-100
  reductionPct: number;
  fields: ExposureField[];
}

export const HINKAL_BSC_POOL_ADDRESS = '0x7cb60446d7635C68EDf1c568cac74A1f98c1Cfa4';
export const MAX_HINKAL_PROOFLESS_LEAVES = 100;

function bytesToHex(bytes: Uint8Array): string {
  return '0x' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomHex32(): string {
  const buf = new Uint8Array(32);
  globalThis.crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', enc);
  return bytesToHex(new Uint8Array(digest));
}

const HEX_ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

function assertValidDecimals(decimals: number): void {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) {
    throw new Error(`Invalid token decimals: ${decimals}`);
  }
}

function sanitizeLabel(raw: string, fallback: string, maxLen = 96): string {
  const clean = String(raw ?? '').replace(/[\x00-\x1f\x7f]/g, '').trim();
  return (clean || fallback).slice(0, maxLen);
}

export function parseAtomicUnits(amount: number | string, decimals: number): bigint {
  assertValidDecimals(decimals);
  if (typeof amount === 'number' && (!Number.isFinite(amount) || amount < 0)) {
    throw new Error(`Invalid numeric amount: ${amount}`);
  }
  const str = String(amount).trim();
  if (str.length === 0 || str.length > 100 || !/^\d+(\.\d+)?$/.test(str)) {
    throw new Error(`Invalid numeric amount: ${str}`);
  }
  const [whole, frac = ''] = str.split('.');
  if (frac.length > decimals) {
    throw new Error(`Amount exceeds ${decimals} decimals: ${str}`);
  }
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(frac.padEnd(decimals, '0') || '0');
}

export function formatAtomicUnits(value: bigint, decimals: number): string {
  assertValidDecimals(decimals);
  const neg = value < 0n;
  const abs = neg ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const frac = (abs % base).toString().padStart(decimals, '0').replace(/0+$/, '');
  return `${neg ? '-' : ''}${whole.toString()}${frac ? '.' + frac : ''}`;
}

/**
 * Computes HinkalHelper.calculateRelayFee parity:
 * relayFee = flatFee + ((balance - flatFee) * variableRateBps) / 10_000
 */
export function calculateHinkalRelayFee(
  balanceAtomic: bigint,
  flatFeeAtomic: bigint,
  variableRateBps: bigint,
): bigint {
  if (balanceAtomic < 0n || flatFeeAtomic < 0n) {
    throw new Error('Relay fee amounts must be non-negative');
  }
  if (variableRateBps < 0n || variableRateBps > 10_000n) {
    throw new Error(`variableRateBps out of range (0..10000): ${variableRateBps.toString()}`);
  }
  if (balanceAtomic <= flatFeeAtomic) return balanceAtomic;
  return flatFeeAtomic + ((balanceAtomic - flatFeeAtomic) * variableRateBps) / 10_000n;
}

export function computeExposureMetrics(recipientCount: number): ExposureMetrics {
  const count = Number.isFinite(recipientCount) ? Math.max(1, Math.floor(recipientCount)) : 1;
  const graphMultiplier = count >= 3 ? 20 : count === 2 ? 15 : 10;
  const fields: ExposureField[] = [
    {
      field: 'Sender Treasury Wallet Link',
      publicOnBscScan: true,
      shieldedViaHinkal: false,
      weight: 25,
      note: 'Public ERC-20 transfer exposes payroll source wallet directly on BscScan.',
    },
    {
      field: 'Recipient Payout Addresses',
      publicOnBscScan: true,
      shieldedViaHinkal: false,
      weight: 20,
      note: 'Shielded UTXO commitments replace plaintext recipient EOA logs.',
    },
    {
      field: 'Exact Salary / Invoice Amount',
      publicOnBscScan: true,
      shieldedViaHinkal: false,
      weight: 20,
      note: 'Encrypted note output hides per-recipient amount from external observers.',
    },
    {
      field: 'Batch Payout Graph Clustering',
      publicOnBscScan: true,
      shieldedViaHinkal: false,
      weight: graphMultiplier,
      note: `${count} payouts share one public pool root without linking source to payees.`,
    },
    {
      field: 'Pool Deposit / Relay Timing',
      publicOnBscScan: true,
      shieldedViaHinkal: true,
      weight: 10,
      note: 'Block timestamp and relayer settlement tx remain publicly observable on BSC.',
    },
    {
      field: 'Gas Payer EOA Exposure',
      publicOnBscScan: true,
      shieldedViaHinkal: false,
      weight: 5,
      note: 'Relayer pays BSC gas, avoiding treasury BNB funding graph leaks.',
    },
  ];

  const totalWeight = fields.reduce((acc, f) => acc + f.weight, 0);
  const publicRaw = fields.filter((f) => f.publicOnBscScan).reduce((acc, f) => acc + f.weight, 0);
  const shieldedRaw = fields.filter((f) => f.shieldedViaHinkal).reduce((acc, f) => acc + f.weight, 0);

  const publicExposureScore = Math.round((publicRaw / totalWeight) * 100);
  const shieldedExposureScore = Math.round((shieldedRaw / totalWeight) * 100);
  const reductionPct = publicExposureScore > 0
    ? Math.round(((publicExposureScore - shieldedExposureScore) / publicExposureScore) * 100)
    : 0;

  return {
    methodology: 'heuristic-field-exposure',
    publicExposureScore,
    shieldedExposureScore,
    reductionPct,
    fields,
  };
}

export async function buildShieldedPayrollPlan(params: {
  tokenSymbol: string;
  tokenAddress: string;
  decimals: number;
  treasuryInputUnits: number | string;
  recipients: PayoutRecipient[];
  flatFeeUnits?: number | string;
  variableRateBps?: number;
  batchLabel?: string;
}): Promise<PayrollPlan> {
  const {
    tokenSymbol,
    tokenAddress,
    decimals,
    treasuryInputUnits,
    recipients,
    flatFeeUnits = '0.5',
    variableRateBps = 30,
    batchLabel = 'payroll-run',
  } = params;

  if (!HEX_ADDRESS_RE.test(tokenAddress)) {
    throw new Error(`Invalid token address: ${tokenAddress}`);
  }
  if (!Number.isInteger(variableRateBps) || variableRateBps < 0 || variableRateBps > 1_000) {
    throw new Error('variableRateBps must be an integer between 0 and 1000 bps');
  }
  if (!Array.isArray(recipients) || !recipients.length) throw new Error('At least one payroll recipient is required');
  if (recipients.length + 1 > MAX_HINKAL_PROOFLESS_LEAVES) {
    throw new Error(`Note count exceeds HinkalHelper.MAX_LEAVES_PD (${MAX_HINKAL_PROOFLESS_LEAVES})`);
  }

  const inputAtomic = parseAtomicUnits(treasuryInputUnits, decimals);
  const flatFeeAtomic = parseAtomicUnits(flatFeeUnits, decimals);
  const recipientAtomics = recipients.map((r, idx) => {
    if (!r || typeof r !== 'object') throw new Error(`Invalid recipient at index ${idx}`);
    const label = sanitizeLabel(r.label, `Recipient ${idx + 1}`);
    const amt = parseAtomicUnits(r.amountUnits, decimals);
    if (amt <= 0n) throw new Error(`Recipient ${label} amount must be > 0`);
    return amt;
  });

  const totalPayoutAtomic = recipientAtomics.reduce((a, b) => a + b, 0n);
  const relayFeeAtomic = calculateHinkalRelayFee(totalPayoutAtomic, flatFeeAtomic, BigInt(variableRateBps));
  const changeAtomic = inputAtomic - totalPayoutAtomic - relayFeeAtomic;

  if (changeAtomic < 0n) {
    throw new Error(
      `Insufficient shielded input: need ${formatAtomicUnits(totalPayoutAtomic + relayFeeAtomic, decimals)} ${tokenSymbol} (including relay fee), have ${formatAtomicUnits(inputAtomic, decimals)}`,
    );
  }

  const batchId = await sha256Hex(`SHADEDESK_BATCH:${batchLabel}:${Date.now()}:${randomHex32()}`);
  const notes: ShieldedNote[] = [];

  for (let i = 0; i < recipients.length; i++) {
    const r = recipients[i];
    const amt = recipientAtomics[i];
    const salt = randomHex32();
    const noteCommitment = await sha256Hex(`NOTE:56:${tokenAddress}:${amt}:${r.stealthAlias}:${salt}`);
    const nullifierHash = await sha256Hex(`NULLIFIER:${batchId}:${i}:${salt}`);
    const encPreview = (await sha256Hex(`ENC:${noteCommitment}:${r.label}`)).slice(0, 26) + '…';
    notes.push({
      index: i,
      kind: 'recipient',
      label: r.label,
      stealthAlias: r.stealthAlias,
      amountAtomic: amt.toString(),
      amountFormatted: formatAtomicUnits(amt, decimals),
      blindingSalt: salt,
      noteCommitment,
      nullifierHash,
      encryptedMemoPreview: encPreview,
    });
  }

  if (changeAtomic > 0n) {
    const salt = randomHex32();
    const changeCommitment = await sha256Hex(`CHANGE:56:${tokenAddress}:${changeAtomic}:${batchId}:${salt}`);
    const nullifierHash = await sha256Hex(`NULLIFIER:${batchId}:change:${salt}`);
    notes.push({
      index: notes.length,
      kind: 'change',
      label: 'Treasury Change Note',
      stealthAlias: 'treasury-self-stealth',
      amountAtomic: changeAtomic.toString(),
      amountFormatted: formatAtomicUnits(changeAtomic, decimals),
      blindingSalt: salt,
      noteCommitment: changeCommitment,
      nullifierHash,
      encryptedMemoPreview: (await sha256Hex(`ENC:${changeCommitment}`)).slice(0, 26) + '…',
    });
  }

  let rollingRoot = batchId;
  for (const n of notes) {
    rollingRoot = await sha256Hex(`${rollingRoot}:${n.index}:${n.amountAtomic}:${n.noteCommitment}:${n.nullifierHash}`);
  }

  const outSum = notes.reduce((acc, n) => acc + BigInt(n.amountAtomic), 0n);
  const conservationOk = inputAtomic === outSum + relayFeeAtomic;

  return {
    batchId,
    chainId: 56,
    tokenSymbol,
    tokenAddress,
    decimals,
    inputBalanceAtomic: inputAtomic.toString(),
    totalPayoutAtomic: totalPayoutAtomic.toString(),
    relayFeeAtomic: relayFeeAtomic.toString(),
    changeAtomic: changeAtomic.toString(),
    conservationOk,
    noteCount: notes.length,
    maxLeavesPdLimit: MAX_HINKAL_PROOFLESS_LEAVES,
    notes,
    batchRoot: rollingRoot,
    exposureMetrics: computeExposureMetrics(recipients.length),
  };
}

export async function createMerchantInvoice(params: {
  tokenSymbol: string;
  tokenAddress: string;
  decimals: number;
  amountUnits: number | string;
  maxRelayerFeeBps?: number;
  merchantLabel: string;
  memoTag?: string;
  ttlMinutes?: number;
}): Promise<MerchantInvoicePayload> {
  const {
    tokenSymbol,
    tokenAddress,
    decimals,
    amountUnits,
    maxRelayerFeeBps = 50,
    merchantLabel,
    memoTag = 'order',
    ttlMinutes = 60,
  } = params;

  if (!HEX_ADDRESS_RE.test(tokenAddress)) {
    throw new Error(`Invalid token address: ${tokenAddress}`);
  }
  const cleanMerchant = sanitizeLabel(merchantLabel, '', 96);
  if (!cleanMerchant) throw new Error('Merchant label is required');
  const cleanMemo = sanitizeLabel(memoTag, 'order', 96);
  const cleanSymbol = sanitizeLabel(tokenSymbol, '', 32);
  if (!cleanSymbol) throw new Error('Token symbol is required');
  const netAmountAtomic = parseAtomicUnits(amountUnits, decimals);
  if (netAmountAtomic <= 0n) throw new Error('Invoice amount must be > 0');
  if (!Number.isInteger(maxRelayerFeeBps) || maxRelayerFeeBps < 0 || maxRelayerFeeBps > 500) {
    throw new Error('Relayer fee cap must be an integer between 0 and 500 bps');
  }
  if (!Number.isFinite(ttlMinutes) || ttlMinutes <= 0 || ttlMinutes > 525_600) {
    throw new Error('Invoice TTL must be between 1 and 525600 minutes');
  }

  const maxRelayerFeeAtomic = (netAmountAtomic * BigInt(maxRelayerFeeBps)) / 10_000n;
  const nonce = randomHex32();
  const invoiceId = await sha256Hex(`INV:56:${cleanMerchant}:${netAmountAtomic}:${nonce}`);
  const encryptedNoteCommitment = await sha256Hex(`INV_NOTE:${invoiceId}:${tokenAddress}:${netAmountAtomic}:${nonce}`);
  const stealthReceiptHash = await sha256Hex(`STEALTH_RECEIPT:${invoiceId}:${cleanMemo}:${nonce}`);
  const expiresAtIso = new Date(Date.now() + ttlMinutes * 60_000).toISOString();

  const uri =
    `shadedesk://pay?chain=56&pool=${HINKAL_BSC_POOL_ADDRESS}` +
    `&token=${tokenAddress}&symbol=${encodeURIComponent(cleanSymbol)}` +
    `&amount=${netAmountAtomic.toString()}&maxFee=${maxRelayerFeeAtomic.toString()}` +
    `&inv=${invoiceId.slice(0, 18)}&comm=${encryptedNoteCommitment.slice(0, 18)}` +
    `&receipt=${stealthReceiptHash.slice(0, 18)}&exp=${encodeURIComponent(expiresAtIso)}`;

  return {
    version: 'shadedesk-invoice-v1',
    invoiceId,
    chainId: 56,
    hinkalPool: HINKAL_BSC_POOL_ADDRESS,
    tokenSymbol: cleanSymbol,
    tokenAddress,
    decimals,
    netAmountAtomic: netAmountAtomic.toString(),
    netAmountFormatted: formatAtomicUnits(netAmountAtomic, decimals),
    maxRelayerFeeAtomic: maxRelayerFeeAtomic.toString(),
    maxRelayerFeeFormatted: formatAtomicUnits(maxRelayerFeeAtomic, decimals),
    encryptedNoteCommitment,
    stealthReceiptHash,
    expiresAtIso,
    memoTag: cleanMemo,
    uri,
  };
}
