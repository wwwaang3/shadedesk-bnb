import snapshot from '../data/hinkalBscSnapshot.json' with { type: 'json' };

export type HinkalMcpCategory =
  | 'balances'
  | 'shielded_transfer'
  | 'x402'
  | 'account'
  | 'public_wallet'
  | 'info';

export interface HinkalMcpToolMeta {
  name: string;
  category: HinkalMcpCategory;
  privacyPreserving: boolean;
  mutatesFunds: boolean;
  sensitiveSecret: boolean;
  summary: string;
}

/**
 * Complete tool catalog verified directly from @hinkal/mcp@0.0.8 README.
 */
export const HINKAL_MCP_TOOLS: readonly HinkalMcpToolMeta[] = [
  // Balances (4)
  { name: 'get_all_balances', category: 'balances', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Public & shielded balances across chains' },
  { name: 'get_balances', category: 'balances', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Shielded balances on one chain' },
  { name: 'get_public_balances', category: 'balances', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'On-chain public wallet balances' },
  { name: 'get_stuck_balances', category: 'balances', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Incomplete private send payouts' },
  // Moving funds shielded (9)
  { name: 'deposit', category: 'shielded_transfer', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Shield public tokens into private balance' },
  { name: 'withdraw', category: 'shielded_transfer', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Unshield private balance to public address' },
  { name: 'deposit_for_other', category: 'shielded_transfer', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Shield into another Hinkal user balance' },
  { name: 'private_transfer', category: 'shielded_transfer', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Shielded-to-shielded transfer with zero trace' },
  { name: 'private_send', category: 'shielded_transfer', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Unlinkable payout to public address(es)' },
  { name: 'private_swap', category: 'shielded_transfer', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Private swap or cross-chain bridge inside pool' },
  { name: 'check_private_send_status', category: 'shielded_transfer', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Poll private_send payout by scheduleId' },
  { name: 'recover_stuck_funds', category: 'shielded_transfer', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Withdraw stuck UTXOs of one token' },
  { name: 'recover_temporary_wallet_funds', category: 'shielded_transfer', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Recover interrupted private swap/bridge funds' },
  // Paid APIs x402 (3)
  { name: 'initiate_x402_request', category: 'x402', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Fetch 402 price quote without paying' },
  { name: 'complete_x402_request', category: 'x402', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Pay quoted x402 API (private by default)' },
  { name: 'recover_x402_temp_wallets', category: 'x402', privacyPreserving: true, mutatesFunds: true, sensitiveSecret: false, summary: 'Sweep stranded x402 temp wallets' },
  // Account (3)
  { name: 'get_wallet_status', category: 'account', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Wallet setup status & addresses' },
  { name: 'get_wallet_addresses', category: 'account', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Public EVM/Solana/Tron deposit addresses' },
  { name: 'export_wallet_key', category: 'account', privacyPreserving: false, mutatesFunds: false, sensitiveSecret: true, summary: 'Reveal wallet private access key (BLOCKED by default)' },
  // Plain public wallet actions (10)
  { name: 'wallet_send', category: 'public_wallet', privacyPreserving: false, mutatesFunds: true, sensitiveSecret: false, summary: 'Plain public token transfer (no privacy)' },
  { name: 'wallet_swap', category: 'public_wallet', privacyPreserving: false, mutatesFunds: true, sensitiveSecret: false, summary: 'Plain public aggregator swap' },
  { name: 'wallet_approve', category: 'public_wallet', privacyPreserving: false, mutatesFunds: true, sensitiveSecret: false, summary: 'Set ERC-20/TRC-20 allowance' },
  { name: 'wallet_execute', category: 'public_wallet', privacyPreserving: false, mutatesFunds: true, sensitiveSecret: false, summary: 'Arbitrary contract calldata execution' },
  { name: 'wallet_sign_message', category: 'public_wallet', privacyPreserving: false, mutatesFunds: false, sensitiveSecret: false, summary: 'Sign arbitrary message' },
  { name: 'wallet_sign_typed_data', category: 'public_wallet', privacyPreserving: false, mutatesFunds: false, sensitiveSecret: false, summary: 'Sign EIP-712 typed data' },
  { name: 'wallet_solana_execute', category: 'public_wallet', privacyPreserving: false, mutatesFunds: true, sensitiveSecret: false, summary: 'Sign/broadcast Solana transaction' },
  { name: 'tron_freeze', category: 'public_wallet', privacyPreserving: false, mutatesFunds: true, sensitiveSecret: false, summary: 'Stake TRX for energy/bandwidth' },
  { name: 'tron_unfreeze', category: 'public_wallet', privacyPreserving: false, mutatesFunds: true, sensitiveSecret: false, summary: 'Unstake TRX' },
  { name: 'tron_delegate_resource', category: 'public_wallet', privacyPreserving: false, mutatesFunds: true, sensitiveSecret: false, summary: 'Delegate Tron energy/bandwidth' },
  // Info (6)
  { name: 'list_chains', category: 'info', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Browse Hinkal supported chains' },
  { name: 'list_tokens', category: 'info', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Browse supported tokens per chain' },
  { name: 'ping', category: 'info', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Check Hinkal API health' },
  { name: 'get_contract_addresses', category: 'info', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Deployed Hinkal contract addresses per chain' },
  { name: 'get_enclave_public_key', category: 'info', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Enclave public key for verification' },
  { name: 'get_enclave_attestation', category: 'info', privacyPreserving: true, mutatesFunds: false, sensitiveSecret: false, summary: 'Verify genuine secure enclave attestation' },
] as const;

export const TOOL_MAP = new Map(HINKAL_MCP_TOOLS.map((t) => [t.name, t]));

export interface GuardPolicy {
  allowedChainIds: number[];
  allowedTokens: string[]; // symbols uppercased (or explicit 0x addresses)
  allowedTokenAddresses?: string[]; // optional explicit verified token addresses
  allowedTools: string[];
  blockedTools: string[];
  perTxCap: number;
  dailyCap: number;
  maxX402Amount: number;
  requirePrivateSource: boolean;
}

const HEX_ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;
const STRICT_DECIMAL_RE = /^\d+(\.\d+)?$/;
const STRICT_INT_RE = /^(?:0|[1-9]\d*)$/;
const STRICT_HEX_INT_RE = /^0x[0-9a-fA-F]+$/;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const SNAPSHOT_TOKEN_ADDRESS_BY_SYMBOL = new Map<string, string>(
  snapshot.tokens.map((t) => [t.symbol.toUpperCase(), t.address.toLowerCase()]),
);

function sanitizeDisplay(value: unknown, maxLen = 64): string {
  return String(value ?? '')
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasUnsafeObjectGraph(value: unknown, depth = 0, seen = new Set<object>()): boolean {
  if (depth > 8) return true;
  if (!value || typeof value !== 'object') return false;
  if (seen.has(value)) return true;
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      if (value.length > 256) return true;
      return value.some((item) => hasUnsafeObjectGraph(item, depth + 1, seen));
    }
    if (!isPlainObject(value)) return true;
    for (const key of Object.getOwnPropertyNames(value)) {
      if (DANGEROUS_KEYS.has(key)) return true;
      if (hasUnsafeObjectGraph((value as Record<string, unknown>)[key], depth + 1, seen)) {
        return true;
      }
    }
    return false;
  } finally {
    seen.delete(value);
  }
}

function clonePolicy(policy: GuardPolicy): GuardPolicy {
  return {
    allowedChainIds: Array.isArray(policy.allowedChainIds)
      ? policy.allowedChainIds.filter((c) => Number.isSafeInteger(c) && c > 0)
      : [],
    allowedTokens: Array.isArray(policy.allowedTokens)
      ? policy.allowedTokens.map((t) => String(t).trim()).filter(Boolean)
      : [],
    ...(policy.allowedTokenAddresses
      ? {
          allowedTokenAddresses: policy.allowedTokenAddresses
            .map((a) => String(a).trim().toLowerCase())
            .filter((a) => HEX_ADDRESS_RE.test(a)),
        }
      : {}),
    allowedTools: Array.isArray(policy.allowedTools) ? policy.allowedTools.map(String) : [],
    blockedTools: Array.isArray(policy.blockedTools) ? policy.blockedTools.map(String) : [],
    perTxCap: policy.perTxCap,
    dailyCap: policy.dailyCap,
    maxX402Amount: policy.maxX402Amount,
    requirePrivateSource: Boolean(policy.requirePrivateSource),
  };
}

function parseStrictNonNegativeAmount(raw: unknown): number {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return Number.NaN;
    return raw;
  }
  if (typeof raw === 'string') {
    const s = raw.trim();
    if (s.length === 0 || s.length > 64 || !STRICT_DECIMAL_RE.test(s)) return Number.NaN;
    const n = Number(s);
    if (!Number.isFinite(n) || n < 0) return Number.NaN;
    return n;
  }
  return Number.NaN;
}

function parseStrictChainId(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw === 'string') {
    const s = raw.trim();
    if (STRICT_INT_RE.test(s)) {
      const n = Number(s);
      return Number.isSafeInteger(n) && n > 0 ? n : null;
    }
    if (STRICT_HEX_INT_RE.test(s)) {
      const big = BigInt(s);
      return big > 0n && big <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(big) : null;
    }
  }
  return null;
}

function isTokenAllowed(rawToken: unknown, policy: GuardPolicy): boolean {
  if (typeof rawToken !== 'string') return false;
  const trimmed = rawToken.trim();
  if (!trimmed || /[\x00-\x1f\x7f]/.test(trimmed)) return false;

  const allowUpper = new Set(policy.allowedTokens.map((t) => t.trim().toUpperCase()));
  const upper = trimmed.toUpperCase();
  if (allowUpper.has(upper)) return true;

  if (HEX_ADDRESS_RE.test(trimmed)) {
    const lower = trimmed.toLowerCase();
    const explicit = new Set((policy.allowedTokenAddresses ?? []).map((a) => a.toLowerCase()));
    if (explicit.has(lower)) return true;
    for (const sym of allowUpper) {
      if (SNAPSHOT_TOKEN_ADDRESS_BY_SYMBOL.get(sym) === lower) return true;
    }
  }
  return false;
}

export const DEFAULT_BSC_GUARD_POLICY: GuardPolicy = {
  allowedChainIds: [56],
  allowedTokens: ['USDT', 'USDC', 'BNB', 'WBNB', 'FDUSD', 'DAI'],
  allowedTools: [
    'get_all_balances',
    'get_balances',
    'get_public_balances',
    'get_stuck_balances',
    'deposit',
    'private_transfer',
    'private_send',
    'private_swap',
    'check_private_send_status',
    'initiate_x402_request',
    'complete_x402_request',
    'list_chains',
    'list_tokens',
    'ping',
    'get_contract_addresses',
    'get_enclave_public_key',
    'get_enclave_attestation',
    'get_wallet_status',
    'get_wallet_addresses',
  ],
  blockedTools: ['export_wallet_key', 'wallet_execute', 'wallet_approve', 'wallet_sign_message', 'wallet_sign_typed_data'],
  perTxCap: 250,
  dailyCap: 1000,
  maxX402Amount: 5,
  requirePrivateSource: true,
};

export interface JsonRpcToolCallRequest {
  jsonrpc: '2.0';
  id: string | number;
  method: 'tools/call';
  params: {
    name: string;
    arguments?: Record<string, unknown>;
  };
}

export interface GuardVerdict {
  allowed: boolean;
  code:
    | 'ALLOWED'
    | 'INVALID_REQUEST'
    | 'INVALID_POLICY'
    | 'UNKNOWN_TOOL'
    | 'BLOCKED_SECRET_TOOL'
    | 'TOOL_BLOCKED_BY_POLICY'
    | 'PUBLIC_ACTION_BLOCKED'
    | 'CHAIN_NOT_ALLOWED'
    | 'TOKEN_NOT_ALLOWED'
    | 'PER_TX_CAP_EXCEEDED'
    | 'DAILY_CAP_EXCEEDED'
    | 'X402_CAP_EXCEEDED'
    | 'INVALID_AMOUNT';
  reason: string;
  toolName: string;
  amountChecked: number;
  windowSpentBefore: number;
  windowSpentAfter: number;
}

export interface SpendLedgerEntry {
  tsMs: number;
  amount: number;
  tool: string;
}

export function extractAmountFromArgs(args: Record<string, unknown>): number {
  let maxSeen = 0;
  let sawAny = false;

  const scalarFields: Array<unknown> = [];
  if (Object.prototype.hasOwnProperty.call(args, 'amount') && args.amount !== undefined) {
    scalarFields.push(args.amount);
  }
  if (Object.prototype.hasOwnProperty.call(args, 'maxAmount') && args.maxAmount !== undefined) {
    scalarFields.push(args.maxAmount);
  }
  if (Object.prototype.hasOwnProperty.call(args, 'value') && args.value !== undefined) {
    scalarFields.push(args.value);
  }

  for (const raw of scalarFields) {
    sawAny = true;
    const n = parseStrictNonNegativeAmount(raw);
    if (!Number.isFinite(n) || n <= 0) return Number.NaN;
    if (n > maxSeen) maxSeen = n;
  }

  if (Object.prototype.hasOwnProperty.call(args, 'recipients') && args.recipients !== undefined) {
    if (!Array.isArray(args.recipients) || args.recipients.length === 0) return Number.NaN;
    sawAny = true;
    let sum = 0;
    for (const r of args.recipients) {
      if (!isPlainObject(r) || !Object.prototype.hasOwnProperty.call(r, 'amount')) {
        return Number.NaN;
      }
      const n = parseStrictNonNegativeAmount(r.amount);
      if (!Number.isFinite(n) || n <= 0) return Number.NaN;
      sum += n;
      if (!Number.isFinite(sum)) return Number.NaN;
    }
    if (sum > maxSeen) maxSeen = sum;
  }

  return sawAny ? maxSeen : 0;
}

export function evaluateMcpToolCall(
  req: JsonRpcToolCallRequest,
  policy: GuardPolicy = DEFAULT_BSC_GUARD_POLICY,
  ledger: SpendLedgerEntry[] = [],
  nowMs = Date.now(),
): GuardVerdict {
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const windowStart = safeNow - 86_400_000;
  let ledgerCorrupt = false;
  const windowSpentBefore = Array.isArray(ledger)
    ? ledger
        .filter((e) => e && Number.isFinite(e.tsMs) && e.tsMs >= windowStart && e.tsMs <= safeNow)
        .reduce((acc, e) => {
          if (!Number.isFinite(e.amount) || e.amount < 0) {
            ledgerCorrupt = true;
            return acc;
          }
          return acc + e.amount;
        }, 0)
    : 0;

  const rawToolName =
    req && typeof req === 'object' && req.params && typeof req.params === 'object' ? req.params.name : '';
  const toolName = sanitizeDisplay(typeof rawToolName === 'string' ? rawToolName : '', 64);

  const deny = (code: GuardVerdict['code'], reason: string, amountChecked = 0): GuardVerdict => ({
    allowed: false,
    code,
    reason,
    toolName,
    amountChecked: Number.isFinite(amountChecked) ? amountChecked : 0,
    windowSpentBefore,
    windowSpentAfter: windowSpentBefore,
  });

  if (
    !policy ||
    !Number.isFinite(policy.perTxCap) ||
    policy.perTxCap < 0 ||
    !Number.isFinite(policy.dailyCap) ||
    policy.dailyCap < 0 ||
    !Number.isFinite(policy.maxX402Amount) ||
    policy.maxX402Amount < 0 ||
    !Array.isArray(policy.allowedChainIds) ||
    !Array.isArray(policy.allowedTokens) ||
    !Array.isArray(policy.allowedTools) ||
    !Array.isArray(policy.blockedTools)
  ) {
    return deny('INVALID_POLICY', 'Guard policy contains invalid or non-finite cap values');
  }
  if (ledgerCorrupt || !Number.isFinite(windowSpentBefore)) {
    return deny('INVALID_POLICY', 'Spend ledger contains invalid or negative entry');
  }

  if (
    !isPlainObject(req) ||
    req.jsonrpc !== '2.0' ||
    req.method !== 'tools/call' ||
    !isPlainObject(req.params) ||
    typeof req.params.name !== 'string'
  ) {
    return deny('INVALID_REQUEST', 'Malformed JSON-RPC 2.0 tools/call request');
  }
  if (req.params.arguments !== undefined && !isPlainObject(req.params.arguments)) {
    return deny('INVALID_REQUEST', 'Tool call arguments must be a plain JSON object');
  }
  const args = req.params.arguments ?? {};
  if (hasUnsafeObjectGraph(args)) {
    return deny('INVALID_REQUEST', 'Tool call arguments rejected (unsafe keys or nesting depth)');
  }

  const exactToolName = req.params.name;
  const meta = TOOL_MAP.get(exactToolName);
  if (!meta) {
    return deny('UNKNOWN_TOOL', `Tool "${toolName}" is not in verified @hinkal/mcp@0.0.8 catalog`);
  }
  if (meta.sensitiveSecret) {
    return deny('BLOCKED_SECRET_TOOL', `Tool "${exactToolName}" exposes wallet private access key and is always blocked`);
  }
  const blockedLower = new Set(policy.blockedTools.map((t) => t.trim().toLowerCase()));
  if (blockedLower.has(exactToolName.toLowerCase())) {
    return deny('TOOL_BLOCKED_BY_POLICY', `Tool "${exactToolName}" is explicitly denied by ShadeDesk firewall policy`);
  }
  if (policy.requirePrivateSource && meta.category === 'public_wallet' && meta.mutatesFunds) {
    return deny('PUBLIC_ACTION_BLOCKED', `Public on-chain action "${exactToolName}" blocked because requirePrivateSource=true`);
  }
  if (policy.requirePrivateSource && exactToolName === 'complete_x402_request' && args.source !== undefined) {
    const src = typeof args.source === 'string' ? args.source.trim().toLowerCase() : '';
    if (src !== 'private') {
      return deny(
        'PUBLIC_ACTION_BLOCKED',
        `complete_x402_request with source="${sanitizeDisplay(args.source, 24)}" blocked; omit source or use "private"`,
      );
    }
  }
  if (!policy.allowedTools.includes(exactToolName)) {
    return deny('TOOL_BLOCKED_BY_POLICY', `Tool "${exactToolName}" is not in policy allowedTools list`);
  }

  // Chain check (required on mutating calls; validated whenever provided)
  if (args.chainId !== undefined) {
    const cid = parseStrictChainId(args.chainId);
    if (cid === null || !policy.allowedChainIds.includes(cid)) {
      return deny(
        'CHAIN_NOT_ALLOWED',
        `chainId ${sanitizeDisplay(args.chainId, 24)} is outside allowedChainIds [${policy.allowedChainIds.join(', ')}]`,
      );
    }
  } else if (meta.mutatesFunds && policy.allowedChainIds.length > 0) {
    return deny(
      'CHAIN_NOT_ALLOWED',
      `State-changing tool "${exactToolName}" must specify an explicit allowed chainId [${policy.allowedChainIds.join(', ')}]`,
    );
  }

  // Token check across all supplied token parameter aliases (prevents token/symbol mismatch bypass)
  for (const key of ['token', 'symbol', 'fromToken'] as const) {
    if (Object.prototype.hasOwnProperty.call(args, key) && args[key] !== undefined && args[key] !== null) {
      if (!isTokenAllowed(args[key], policy)) {
        return deny(
          'TOKEN_NOT_ALLOWED',
          `Token "${sanitizeDisplay(args[key], 44)}" (${key}) is not in allowedTokens [${policy.allowedTokens.map((t) => t.toUpperCase()).join(', ')}]`,
        );
      }
    }
  }

  if (!meta.mutatesFunds) {
    return {
      allowed: true,
      code: 'ALLOWED',
      reason: `Read-only @hinkal/mcp tool "${exactToolName}" allowed`,
      toolName: exactToolName,
      amountChecked: 0,
      windowSpentBefore,
      windowSpentAfter: windowSpentBefore,
    };
  }

  const amount = extractAmountFromArgs(args);
  if (!Number.isFinite(amount) || amount <= 0) {
    return deny('INVALID_AMOUNT', `State-changing tool "${exactToolName}" requires a positive finite numeric amount`, amount);
  }
  if (exactToolName === 'complete_x402_request' && amount > policy.maxX402Amount) {
    return deny('X402_CAP_EXCEEDED', `x402 payment ${amount} exceeds maxX402Amount ${policy.maxX402Amount}`, amount);
  }
  if (amount > policy.perTxCap) {
    return deny('PER_TX_CAP_EXCEEDED', `Amount ${amount} exceeds perTxCap ${policy.perTxCap}`, amount);
  }
  if (windowSpentBefore + amount > policy.dailyCap) {
    return deny(
      'DAILY_CAP_EXCEEDED',
      `Rolling 24h spend ${windowSpentBefore} + ${amount} exceeds dailyCap ${policy.dailyCap}`,
      amount,
    );
  }

  return {
    allowed: true,
    code: 'ALLOWED',
    reason: `Shielded tool "${exactToolName}" passed policy checks (${amount} within ${policy.perTxCap}/tx, ${windowSpentBefore + amount}/${policy.dailyCap} 24h)`,
    toolName: exactToolName,
    amountChecked: amount,
    windowSpentBefore,
    windowSpentAfter: windowSpentBefore + amount,
  };
}

export function createGuardHandler(policy: GuardPolicy = DEFAULT_BSC_GUARD_POLICY) {
  let activePolicy = clonePolicy(policy);
  const ledger: SpendLedgerEntry[] = [];
  return {
    ledger,
    updatePolicy(nextPolicy: GuardPolicy) {
      activePolicy = clonePolicy(nextPolicy);
    },
    handleRequest(req: JsonRpcToolCallRequest, nowMs = Date.now()): {
      verdict: GuardVerdict;
      jsonRpcError?: { jsonrpc: '2.0'; id: string | number; error: { code: number; message: string; data: GuardVerdict } };
    } {
      const verdict = evaluateMcpToolCall(req, activePolicy, ledger, nowMs);
      if (verdict.allowed && verdict.amountChecked > 0) {
        ledger.push({ tsMs: Number.isFinite(nowMs) ? nowMs : Date.now(), amount: verdict.amountChecked, tool: verdict.toolName });
      }
      if (!verdict.allowed) {
        return {
          verdict,
          jsonRpcError: {
            jsonrpc: '2.0',
            id: req && typeof req === 'object' && 'id' in req ? req.id : -1,
            error: {
              code: -32001,
              message: `ShadeDesk MCP Guard denied: ${verdict.reason}`,
              data: verdict,
            },
          },
        };
      }
      return { verdict };
    },
  };
}

export function buildMcpClientConfig(policy: GuardPolicy = DEFAULT_BSC_GUARD_POLICY): string {
  const safe = clonePolicy(policy);
  const perTxCap = Number.isFinite(safe.perTxCap) && safe.perTxCap >= 0 ? safe.perTxCap : 0;
  const dailyCap = Number.isFinite(safe.dailyCap) && safe.dailyCap >= 0 ? safe.dailyCap : 0;
  const maxX402Amount = Number.isFinite(safe.maxX402Amount) && safe.maxX402Amount >= 0 ? safe.maxX402Amount : 0;
  return JSON.stringify(
    {
      mcpServers: {
        'shadedesk-hinkal-bnb': {
          command: 'node',
          args: ['./cli/shadedesk.mjs', 'guard-check', '--chain', '56'],
          env: {
            SHADEDESK_ALLOWED_CHAINS: safe.allowedChainIds.join(','),
            SHADEDESK_PER_TX_CAP: String(perTxCap),
            SHADEDESK_DAILY_CAP: String(dailyCap),
            SHADEDESK_X402_CAP: String(maxX402Amount),
            SHADEDESK_REQUIRE_PRIVATE: String(safe.requirePrivateSource),
            UPSTREAM_MCP_CMD: 'hinkal-mcp',
          },
        },
      },
    },
    null,
    2,
  );
}
