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
  allowedTokens: string[]; // symbols uppercased
  allowedTools: string[];
  blockedTools: string[];
  perTxCap: number;
  dailyCap: number;
  maxX402Amount: number;
  requirePrivateSource: boolean;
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
  const candidates = [args.amount, args.maxAmount, args.value];
  for (const c of candidates) {
    if (typeof c === 'number' && Number.isFinite(c)) return c;
    if (typeof c === 'string' && c.trim() !== '') {
      const n = Number(c);
      if (Number.isFinite(n)) return n;
    }
  }
  if (Array.isArray(args.recipients)) {
    let sum = 0;
    for (const r of args.recipients) {
      if (r && typeof r === 'object' && 'amount' in r) {
        const n = Number((r as Record<string, unknown>).amount);
        if (Number.isFinite(n)) sum += n;
      }
    }
    if (sum > 0) return sum;
  }
  return 0;
}

export function evaluateMcpToolCall(
  req: JsonRpcToolCallRequest,
  policy: GuardPolicy = DEFAULT_BSC_GUARD_POLICY,
  ledger: SpendLedgerEntry[] = [],
  nowMs = Date.now(),
): GuardVerdict {
  const toolName = req.params.name;
  const args = req.params.arguments ?? {};
  const meta = TOOL_MAP.get(toolName);
  const windowStart = nowMs - 86_400_000;
  const windowSpentBefore = ledger
    .filter((e) => e.tsMs >= windowStart && e.tsMs <= nowMs)
    .reduce((acc, e) => acc + e.amount, 0);

  const deny = (code: GuardVerdict['code'], reason: string, amountChecked = 0): GuardVerdict => ({
    allowed: false,
    code,
    reason,
    toolName,
    amountChecked,
    windowSpentBefore,
    windowSpentAfter: windowSpentBefore,
  });

  if (!meta) {
    return deny('UNKNOWN_TOOL', `Tool "${toolName}" is not in verified @hinkal/mcp@0.0.8 catalog`);
  }
  if (meta.sensitiveSecret) {
    return deny('BLOCKED_SECRET_TOOL', `Tool "${toolName}" exposes wallet private access key and is always blocked`);
  }
  if (policy.blockedTools.includes(toolName)) {
    return deny('TOOL_BLOCKED_BY_POLICY', `Tool "${toolName}" is explicitly denied by ShadeDesk firewall policy`);
  }
  if (policy.requirePrivateSource && meta.category === 'public_wallet' && meta.mutatesFunds) {
    return deny('PUBLIC_ACTION_BLOCKED', `Public on-chain action "${toolName}" blocked because requirePrivateSource=true`);
  }
  if (policy.requirePrivateSource && toolName === 'complete_x402_request' && args.source === 'public') {
    return deny('PUBLIC_ACTION_BLOCKED', 'complete_x402_request with source="public" blocked; omit source to pay privately');
  }
  if (!policy.allowedTools.includes(toolName)) {
    return deny('TOOL_BLOCKED_BY_POLICY', `Tool "${toolName}" is not in policy allowedTools list`);
  }

  // Chain check (when provided)
  if (args.chainId !== undefined) {
    const cid = Number(args.chainId);
    if (!policy.allowedChainIds.includes(cid)) {
      return deny('CHAIN_NOT_ALLOWED', `chainId ${cid} is outside allowedChainIds [${policy.allowedChainIds.join(', ')}]`);
    }
  }

  // Token check (when provided)
  const rawToken = args.token ?? args.symbol ?? args.fromToken;
  if (typeof rawToken === 'string' && rawToken.trim() !== '') {
    const sym = rawToken.trim().toUpperCase();
    const allowUpper = policy.allowedTokens.map((t) => t.toUpperCase());
    if (!allowUpper.includes(sym) && !sym.startsWith('0X')) {
      return deny('TOKEN_NOT_ALLOWED', `Token "${rawToken}" is not in allowedTokens [${allowUpper.join(', ')}]`);
    }
  }

  if (!meta.mutatesFunds) {
    return {
      allowed: true,
      code: 'ALLOWED',
      reason: `Read-only @hinkal/mcp tool "${toolName}" allowed`,
      toolName,
      amountChecked: 0,
      windowSpentBefore,
      windowSpentAfter: windowSpentBefore,
    };
  }

  const amount = extractAmountFromArgs(args);
  if (!Number.isFinite(amount) || amount <= 0) {
    return deny('INVALID_AMOUNT', `State-changing tool "${toolName}" requires a positive numeric amount`, amount);
  }
  if (toolName === 'complete_x402_request' && amount > policy.maxX402Amount) {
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
    reason: `Shielded tool "${toolName}" passed policy checks (${amount} within ${policy.perTxCap}/tx, ${windowSpentBefore + amount}/${policy.dailyCap} 24h)`,
    toolName,
    amountChecked: amount,
    windowSpentBefore,
    windowSpentAfter: windowSpentBefore + amount,
  };
}

export function createGuardHandler(policy: GuardPolicy = DEFAULT_BSC_GUARD_POLICY) {
  const ledger: SpendLedgerEntry[] = [];
  return {
    ledger,
    handleRequest(req: JsonRpcToolCallRequest, nowMs = Date.now()): {
      verdict: GuardVerdict;
      jsonRpcError?: { jsonrpc: '2.0'; id: string | number; error: { code: number; message: string; data: GuardVerdict } };
    } {
      const verdict = evaluateMcpToolCall(req, policy, ledger, nowMs);
      if (verdict.allowed && verdict.amountChecked > 0) {
        ledger.push({ tsMs: nowMs, amount: verdict.amountChecked, tool: verdict.toolName });
      }
      if (!verdict.allowed) {
        return {
          verdict,
          jsonRpcError: {
            jsonrpc: '2.0',
            id: req.id,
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
  return JSON.stringify(
    {
      mcpServers: {
        'shadedesk-hinkal-bnb': {
          command: 'node',
          args: ['./cli/shadedesk.mjs', 'guard-check', '--chain', '56'],
          env: {
            SHADEDESK_ALLOWED_CHAINS: policy.allowedChainIds.join(','),
            SHADEDESK_PER_TX_CAP: String(policy.perTxCap),
            SHADEDESK_DAILY_CAP: String(policy.dailyCap),
            SHADEDESK_X402_CAP: String(policy.maxX402Amount),
            SHADEDESK_REQUIRE_PRIVATE: String(policy.requirePrivateSource),
            UPSTREAM_MCP_CMD: 'hinkal-mcp',
          },
        },
      },
    },
    null,
    2,
  );
}
