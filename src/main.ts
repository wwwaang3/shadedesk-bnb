import QRCode from 'qrcode';
import './styles.css';
import {
  fetchLiveHinkalBscTelemetry,
  getSnapshotRegistry,
  type HinkalBscTelemetry,
} from './core/hinkalBsc.ts';
import {
  buildShieldedPayrollPlan,
  createMerchantInvoice,
  formatAtomicUnits,
  type MerchantInvoicePayload,
  type PayrollPlan,
} from './core/shieldedFlow.ts';
import {
  ALL_DISCLOSABLE_FIELDS,
  createSelectiveDisclosure,
  verifyAndDecryptDisclosure,
  type DisclosableField,
  type DisclosureRecord,
  type EncryptedDisclosurePackage,
  type ViewingKeyVerificationResult,
} from './core/viewingKey.ts';
import {
  DEFAULT_BSC_GUARD_POLICY,
  HINKAL_MCP_TOOLS,
  buildMcpClientConfig,
  createGuardHandler,
  type GuardPolicy,
  type GuardVerdict,
} from './core/mcpGuard.ts';

type TabId = 'registry' | 'payroll' | 'viewing' | 'mcp';

interface AppState {
  activeTab: TabId;
  telemetry: HinkalBscTelemetry | null;
  telemetryLoading: boolean;
  tokenFilter: string;
  // Tab 2: Payroll & Checkout
  payrollToken: string;
  treasuryInput: string;
  flatFee: string;
  variableBps: number;
  payrollRecipientsText: string;
  payrollPlan: PayrollPlan | null;
  payrollError: string;
  merchantLabel: string;
  invoiceToken: string;
  invoiceAmount: string;
  invoiceFeeBps: number;
  invoiceMemo: string;
  invoice: MerchantInvoicePayload | null;
  invoiceError: string;
  invoiceQrSvg: string;
  // Tab 3: Viewing Key
  vkRecord: DisclosureRecord;
  vkSelectedFields: Set<DisclosableField>;
  vkString: string;
  vkPackage: EncryptedDisclosurePackage | null;
  vkExpectedCommitment: string;
  vkInputKey: string;
  vkVerifyResult: ViewingKeyVerificationResult | null;
  vkTampered: boolean;
  // Tab 4: MCP Guard
  guardPolicy: GuardPolicy;
  guardHandler: ReturnType<typeof createGuardHandler>;
  guardLog: Array<{ tool: string; args: string; verdict: GuardVerdict; jsonRpcError?: string }>;
  mcpToolInput: string;
  mcpTokenInput: string;
  mcpAmountInput: string;
  mcpChainInput: string;
  mcpSourceInput: string;
  mcpFilter: string;
  copyFlash: string;
}

const DEFAULT_PAYROLL_TEXT = [
  'Core Protocol Dev | dev.hinkal.stealth | 3200',
  'ZK Circuit Auditor | audit.hinkal.stealth | 2400',
  'Design Ops Lead | ops.hinkal.stealth | 1400',
].join('\n');

const state: AppState = {
  activeTab: 'registry',
  telemetry: null,
  telemetryLoading: true,
  tokenFilter: '',
  payrollToken: 'USDT',
  treasuryInput: '10000',
  flatFee: '0.5',
  variableBps: 30,
  payrollRecipientsText: DEFAULT_PAYROLL_TEXT,
  payrollPlan: null,
  payrollError: '',
  merchantLabel: 'ShadeDesk Cloud Labs',
  invoiceToken: 'USDT',
  invoiceAmount: '250',
  invoiceFeeBps: 50,
  invoiceMemo: 'inv-bsc-2026-1042',
  invoice: null,
  invoiceError: '',
  invoiceQrSvg: '',
  vkRecord: {
    invoiceId: '0x7c9e2a418f3b0d55e1a0c98261e4b30f129ab34c',
    chainId: 56,
    tokenSymbol: 'USDT',
    amount: '2400.00',
    relayerFee: '7.6985',
    recipientStealth: 'stealth:bsc:0x2b84e19a…f91c',
    timestamp: '2026-12-19T14:20:00Z',
    memo: 'Q4 Security Audit Milestone #2 (internal)',
    auditorLabel: 'External Compliance Review',
  },
  vkSelectedFields: new Set<DisclosableField>([
    'invoiceId',
    'chainId',
    'tokenSymbol',
    'amount',
    'timestamp',
    'auditorLabel',
  ]),
  vkString: '',
  vkPackage: null,
  vkExpectedCommitment: '',
  vkInputKey: '',
  vkVerifyResult: null,
  vkTampered: false,
  guardPolicy: {
    ...DEFAULT_BSC_GUARD_POLICY,
    allowedChainIds: [...DEFAULT_BSC_GUARD_POLICY.allowedChainIds],
    allowedTokens: [...DEFAULT_BSC_GUARD_POLICY.allowedTokens],
    allowedTools: [...DEFAULT_BSC_GUARD_POLICY.allowedTools],
    blockedTools: [...DEFAULT_BSC_GUARD_POLICY.blockedTools],
  },
  guardHandler: createGuardHandler(DEFAULT_BSC_GUARD_POLICY),
  guardLog: [],
  mcpToolInput: 'private_send',
  mcpTokenInput: 'USDT',
  mcpAmountInput: '120',
  mcpChainInput: '56',
  mcpSourceInput: 'private',
  mcpFilter: '',
  copyFlash: '',
};

function esc(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeHexAddr(addr: string): string {
  return /^0x[0-9a-fA-F]{40}$/.test(addr) ? addr : '0x0000000000000000000000000000000000000000';
}

function clampPct(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
}

function parseFiniteNumOr(raw: string, fallback: number, min = 0): number {
  const s = raw.trim();
  if (s === '') return fallback;
  const n = Number(s);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, n);
}

function shortAddr(addr: string, head = 8, tail = 6): string {
  if (!addr || addr.length <= head + tail + 3) return addr;
  return `${addr.slice(0, head)}…${addr.slice(-tail)}`;
}

function resolveToken(symbol: string) {
  const list = state.telemetry?.tokens ?? getSnapshotRegistry().tokens;
  return (
    list.find((t) => t.symbol.toUpperCase() === symbol.toUpperCase()) ?? {
      symbol: 'USDT',
      address: '0x55d398326f99059fF775485246999027B3197955',
      decimals: 18,
    }
  );
}

function parseRecipients(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label = 'Recipient', stealthAlias = 'alias.stealth', amountStr = '0'] = line
        .split('|')
        .map((p) => p.trim());
      return { label, stealthAlias, amountUnits: amountStr };
    });
}

async function computePayroll() {
  state.payrollError = '';
  try {
    const tok = resolveToken(state.payrollToken);
    const recipients = parseRecipients(state.payrollRecipientsText);
    state.payrollPlan = await buildShieldedPayrollPlan({
      tokenSymbol: tok.symbol,
      tokenAddress: tok.address,
      decimals: tok.decimals,
      treasuryInputUnits: state.treasuryInput,
      recipients,
      flatFeeUnits: state.flatFee,
      variableRateBps: state.variableBps,
      batchLabel: 'web-payroll',
    });
  } catch (err) {
    state.payrollError = err instanceof Error ? err.message : String(err);
  }
}

async function computeInvoice() {
  state.invoiceError = '';
  try {
    const tok = resolveToken(state.invoiceToken);
    const inv = await createMerchantInvoice({
      tokenSymbol: tok.symbol,
      tokenAddress: tok.address,
      decimals: tok.decimals,
      amountUnits: state.invoiceAmount,
      maxRelayerFeeBps: state.invoiceFeeBps,
      merchantLabel: state.merchantLabel,
      memoTag: state.invoiceMemo,
      ttlMinutes: 60,
    });
    const svg = await QRCode.toString(inv.uri, {
      type: 'svg',
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0b0f14', light: '#ffffff' },
    });
    state.invoice = inv;
    state.invoiceQrSvg = svg.trim().startsWith('<svg') ? svg : '';
  } catch (err) {
    state.invoiceError = err instanceof Error ? err.message : String(err);
  }
}

async function mintDisclosure() {
  const fields = Array.from(state.vkSelectedFields);
  if (!fields.length) return;
  const { viewingKey, pkg } = await createSelectiveDisclosure(state.vkRecord, fields);
  state.vkString = viewingKey;
  state.vkInputKey = viewingKey;
  state.vkPackage = pkg;
  state.vkExpectedCommitment = pkg.sha256Commitment;
  state.vkTampered = false;
  state.vkVerifyResult = await verifyAndDecryptDisclosure(pkg, viewingKey, pkg.sha256Commitment);
}

async function runDisclosureVerify(tamper = false) {
  if (!state.vkPackage) return;
  state.vkTampered = tamper;
  const pkgToVerify = tamper
    ? {
        ...state.vkPackage,
        ciphertextBase64Url:
          (state.vkPackage.ciphertextBase64Url[0] === 'A' ? 'B' : 'A') +
          state.vkPackage.ciphertextBase64Url.slice(1),
      }
    : state.vkPackage;
  state.vkVerifyResult = await verifyAndDecryptDisclosure(
    pkgToVerify,
    state.vkInputKey.trim(),
    state.vkExpectedCommitment.trim(),
  );
}

function resetGuardHandler() {
  state.guardHandler = createGuardHandler(state.guardPolicy);
  state.guardLog = [];
}

function runGuardScenario(
  tool: string,
  args: Record<string, unknown>,
  nowMs = Date.now(),
) {
  const res = state.guardHandler.handleRequest(
    {
      jsonrpc: '2.0',
      id: state.guardLog.length + 1,
      method: 'tools/call',
      params: { name: tool, arguments: args },
    },
    nowMs,
  );
  state.guardLog.unshift({
    tool,
    args: JSON.stringify(args),
    verdict: res.verdict,
    jsonRpcError: res.jsonRpcError ? JSON.stringify(res.jsonRpcError, null, 2) : undefined,
  });
  state.guardLog = state.guardLog.slice(0, 12);
}

async function seedInitialState() {
  await Promise.all([computePayroll(), computeInvoice(), mintDisclosure()]);
  // Seed realistic initial MCP guard audit examples
  resetGuardHandler();
  const base = Date.now() - 15 * 60_000;
  runGuardScenario('get_contract_addresses', { chainId: 56 }, base);
  runGuardScenario('private_send', { chainId: 56, token: 'USDT', amount: 180 }, base + 60_000);
  runGuardScenario('export_wallet_key', {}, base + 120_000);
  runGuardScenario('wallet_send', { chainId: 56, token: 'USDT', amount: 25 }, base + 180_000);
  render();
}

function copyText(text: string, label: string) {
  navigator.clipboard?.writeText(text).catch(() => {});
  state.copyFlash = label;
  render();
  setTimeout(() => {
    if (state.copyFlash === label) {
      state.copyFlash = '';
      render();
    }
  }, 1400);
}

function logoSvg(): string {
  return `<svg class="brand-mark" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#101720" stroke="#223244" stroke-width="2"/>
    <path d="M32 11L50 20V35C50 45.5 41.8 52.8 32 55C22.2 52.8 14 45.5 14 35V20L32 11Z" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="2.5"/>
    <path d="M23 30L32 23L41 30V39L32 45L23 39V30Z" fill="#0b0f14" stroke="#f59e0b" stroke-width="2"/>
    <circle cx="32" cy="34" r="3.2" fill="#34d399"/>
  </svg>`;
}

function renderRegistryTab(): string {
  const t = state.telemetry;
  const snap = getSnapshotRegistry();
  const contracts = t?.contracts ?? snap.contracts;
  const tokens = t?.tokens ?? snap.tokens;
  const filter = state.tokenFilter.trim().toLowerCase();
  const filteredTokens = filter
    ? tokens.filter(
        (tok) =>
          tok.symbol.toLowerCase().includes(filter) ||
          tok.name.toLowerCase().includes(filter) ||
          tok.address.toLowerCase().includes(filter),
      )
    : tokens;
  const liveCount = contracts.filter((c) => c.verifiedLive).length;
  const poolText = (t?.poolBalances ?? [])
    .filter((b) => b.symbol !== 'WBNB')
    .map((b) => `${b.symbol} ${Number(b.balance).toFixed(2)}`)
    .join(' · ');

  return `
    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi-label">BNB Chain Block</div>
        <div class="kpi-val">${t ? t.blockNumber.toLocaleString() : 'Syncing…'}</div>
        <div class="kpi-sub">${t ? (t.source === 'live-bsc-rpc' ? `Live · ${esc(t.rpcUrl.replace('https://', ''))}` : 'Snapshot fallback') : 'Querying BSC 56 RPC'}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">BSC Gas Price</div>
        <div class="kpi-val">${t ? `${esc(t.gasPriceGwei)} gwei` : '—'}</div>
        <div class="kpi-sub">Sample relay fee (1000, 30bps): ${esc(t?.sampleRelayFee1000Units ?? '3.4985')}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Hinkal Contracts</div>
        <div class="kpi-val">${t ? `${liveCount}/10` : '10'} <span style="font-size:12px;color:var(--emerald)">verified</span></div>
        <div class="kpi-sub">Poseidon2 ${(t?.poseidon2.bytecodeBytes ?? 9743).toLocaleString()}B · Poseidon4 ${(t?.poseidon4.bytecodeBytes ?? 16276).toLocaleString()}B</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Shielded Tokens (56)</div>
        <div class="kpi-val">${tokens.length}</div>
        <div class="kpi-sub">${t?.tokenSource === 'live-hinkal-api' ? 'Live Hinkal token API' : 'Verified @hinkal/common snapshot'}</div>
      </div>
    </div>

    <div class="pool-bar">
      <div class="pool-chip">
        <div class="pool-chip-k">Live Merkle Root (getRootHash)</div>
        <div class="pool-chip-v" title="${esc(t?.rootHash ?? '')}">${esc(t ? shortAddr(t.rootHash, 14, 8) : 'Loading…')}</div>
      </div>
      <div class="pool-chip">
        <div class="pool-chip-k">RelayStore (${t?.relayStore.length ?? 2} Active Relays)</div>
        <div class="pool-chip-v" title="${esc(t?.relayStore.join(', ') ?? '')}">${esc(t?.relayStore[0] ? shortAddr(t.relayStore[0], 10, 6) + (t.relayStore.length > 1 ? ` +${t.relayStore.length - 1}` : '') : 'Loading…')}</div>
      </div>
      <div class="pool-chip">
        <div class="pool-chip-k">Pool Balances (Live Mainnet)</div>
        <div class="pool-chip-v" title="${esc(poolText)}">${esc(poolText || 'Loading…')}</div>
      </div>
      <div class="pool-chip">
        <div class="pool-chip-k">Constraints &amp; Governance</div>
        <div class="pool-chip-v">MAX_LEAVES_PD ${t?.maxLeavesPd ?? 100} · RVF v${t?.vaultVersionCount ?? 1} · Timelock</div>
      </div>
    </div>

    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Official Hinkal Deployments — BNB Chain (56)</h2>
          <span class="pill ${t?.source === 'live-bsc-rpc' ? 'pill-emerald' : 'pill-amber'}"><span class="dot"></span>${t?.source === 'live-bsc-rpc' ? 'eth_getCode Live' : 'Snapshot Fallback'}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Contract</th>
                <th>Address (BscScan)</th>
                <th class="num">Bytecode</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${contracts
                .map(
                  (c) => `<tr>
                    <td><strong>${esc(c.label)}</strong></td>
                    <td class="mono"><a href="https://bscscan.com/address/${esc(safeHexAddr(c.address))}" target="_blank" rel="noreferrer">${esc(shortAddr(c.address, 10, 6))}</a></td>
                    <td class="num">${c.bytecodeBytes.toLocaleString()} B</td>
                    <td><span class="pill ${c.verifiedLive ? 'pill-emerald' : 'pill-amber'}">${c.verifiedLive ? 'LIVE' : 'SNAP'}</span></td>
                  </tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Supported Shielded Tokens (${filteredTokens.length}/${tokens.length})</h2>
          <span class="panel-note">POST /server/get-tokens-for-chain</span>
        </div>
        <div class="mb-8">
          <input id="token-filter" type="text" placeholder="Filter by symbol, name, or 0x address…" value="${esc(state.tokenFilter)}" />
        </div>
        <div class="token-list">
          ${filteredTokens
            .map(
              (tok) => `<div class="token-row">
                <div style="min-width:0">
                  <strong>${esc(tok.symbol)}</strong>
                  <span style="color:var(--text-muted);font-size:11px;margin-left:5px">${esc(tok.name)}</span>
                </div>
                <div class="mono" style="font-size:11px;color:var(--text-dim);white-space:nowrap">
                  ${tok.address === '0x0000000000000000000000000000000000000000' ? 'Native' : `<a href="https://bscscan.com/token/${esc(safeHexAddr(tok.address))}" target="_blank" rel="noreferrer">${esc(shortAddr(tok.address, 8, 5))}</a>`} · ${tok.decimals}d
                </div>
              </div>`,
            )
            .join('')}
        </div>
        <div class="btn-row mt-8" style="justify-content:space-between">
          <span class="panel-note">Source: ${esc(snap.sourcePackage)} · Honest live RPC + verified fallback</span>
          <button class="btn" id="btn-refresh-live">Refresh Live RPC</button>
        </div>
      </section>
    </div>
  `;
}

function renderPayrollTab(): string {
  const plan = state.payrollPlan;
  const inv = state.invoice;
  const tokenOptions = ['USDT', 'USDC', 'FDUSD', 'DAI', 'WBNB']
    .map((s) => `<option value="${s}" ${state.payrollToken === s ? 'selected' : ''}>${s}</option>`)
    .join('');
  const invTokenOptions = ['USDT', 'USDC', 'FDUSD', 'DAI', 'WBNB']
    .map((s) => `<option value="${s}" ${state.invoiceToken === s ? 'selected' : ''}>${s}</option>`)
    .join('');

  return `
    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Shielded UTXO Payroll Splitter (Local Simulation)</h2>
          <span class="pill pill-emerald">${plan?.conservationOk ? 'CONSERVED ✓' : 'CHECK INPUT'}</span>
        </div>
        <div class="form-row-3">
          <div>
            <label class="field-lbl" for="pay-token">Token (BSC 56)</label>
            <select id="pay-token">${tokenOptions}</select>
          </div>
          <div>
            <label class="field-lbl" for="pay-input">Treasury Input</label>
            <input id="pay-input" type="text" value="${esc(state.treasuryInput)}" />
          </div>
          <div>
            <label class="field-lbl" for="pay-bps">Relay Rate (bps)</label>
            <input id="pay-bps" type="number" min="0" max="300" value="${esc(state.variableBps)}" />
          </div>
        </div>
        <div class="mb-8">
          <label class="field-lbl" for="pay-recipients">Recipients (Label | Stealth Alias | Amount)</label>
          <textarea id="pay-recipients" rows="3">${esc(state.payrollRecipientsText)}</textarea>
        </div>
        <div class="btn-row mb-8">
          <button class="btn btn-primary" id="btn-run-payroll">Recompute UTXO Split</button>
          <span class="panel-note">Flat relay fee: ${esc(state.flatFee)} ${esc(state.payrollToken)} · Max notes: 100 (MAX_LEAVES_PD)</span>
        </div>
        ${state.payrollError ? `<div class="pill pill-rose mb-8">${esc(state.payrollError)}</div>` : ''}
        ${
          plan
            ? `
          <div class="pool-bar" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:8px">
            <div class="pool-chip">
              <div class="pool-chip-k">Total Payout</div>
              <div class="pool-chip-v">${esc(formatAtomicUnits(BigInt(plan.totalPayoutAtomic), plan.decimals))} ${esc(plan.tokenSymbol)}</div>
            </div>
            <div class="pool-chip">
              <div class="pool-chip-k">Hinkal Relay Fee</div>
              <div class="pool-chip-v" style="color:var(--amber)">${esc(formatAtomicUnits(BigInt(plan.relayFeeAtomic), plan.decimals))} ${esc(plan.tokenSymbol)}</div>
            </div>
            <div class="pool-chip">
              <div class="pool-chip-k">Treasury Change</div>
              <div class="pool-chip-v" style="color:var(--emerald)">${esc(formatAtomicUnits(BigInt(plan.changeAtomic), plan.decimals))} ${esc(plan.tokenSymbol)}</div>
            </div>
          </div>
          <div class="table-wrap mb-8">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Note Label</th>
                  <th class="num">Amount</th>
                  <th>Commitment</th>
                  <th>Nullifier</th>
                </tr>
              </thead>
              <tbody>
                ${plan.notes
                  .map(
                    (n) => `<tr>
                      <td class="mono">${n.index}</td>
                      <td><strong>${esc(n.label)}</strong> <span class="pill ${n.kind === 'change' ? 'pill-amber' : 'pill-emerald'}">${n.kind}</span></td>
                      <td class="num">${esc(n.amountFormatted)}</td>
                      <td class="mono">${esc(shortAddr(n.noteCommitment, 10, 4))}</td>
                      <td class="mono">${esc(shortAddr(n.nullifierHash, 10, 4))}</td>
                    </tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          <div style="border-top:1px solid var(--border);padding-top:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <strong style="font-size:12px">BscScan Metadata Exposure Comparison</strong>
              <span class="pill pill-amber">Heuristic Score · −${plan.exposureMetrics.reductionPct}%</span>
            </div>
            <div class="bar-group">
              <div class="bar-label"><span>Public ERC-20 Batch Payroll (direct BscScan visibility)</span><span class="mono">${clampPct(plan.exposureMetrics.publicExposureScore)}/100</span></div>
              <div class="bar-track"><div class="bar-fill-rose" style="width:${clampPct(plan.exposureMetrics.publicExposureScore)}%"></div></div>
            </div>
            <div class="bar-group">
              <div class="bar-label"><span>Shielded via Hinkal Pool (tx timestamp &amp; relay remain observable)</span><span class="mono">${clampPct(plan.exposureMetrics.shieldedExposureScore)}/100</span></div>
              <div class="bar-track"><div class="bar-fill-emerald" style="width:${clampPct(plan.exposureMetrics.shieldedExposureScore)}%"></div></div>
            </div>
          </div>`
            : ''
        }
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Merchant Stealth Checkout Invoice</h2>
          <span class="pill pill-amber">shadedesk-invoice-v1</span>
        </div>
        <div class="form-row">
          <div>
            <label class="field-lbl" for="inv-merchant">Merchant Label</label>
            <input id="inv-merchant" type="text" value="${esc(state.merchantLabel)}" />
          </div>
          <div>
            <label class="field-lbl" for="inv-memo">Memo / Order Tag</label>
            <input id="inv-memo" type="text" value="${esc(state.invoiceMemo)}" />
          </div>
        </div>
        <div class="form-row-3">
          <div>
            <label class="field-lbl" for="inv-token">Token</label>
            <select id="inv-token">${invTokenOptions}</select>
          </div>
          <div>
            <label class="field-lbl" for="inv-amount">Net Amount</label>
            <input id="inv-amount" type="text" value="${esc(state.invoiceAmount)}" />
          </div>
          <div>
            <label class="field-lbl" for="inv-bps">Max Fee (bps)</label>
            <input id="inv-bps" type="number" min="0" max="500" value="${esc(state.invoiceFeeBps)}" />
          </div>
        </div>
        <div class="btn-row mb-8">
          <button class="btn btn-primary" id="btn-gen-invoice">Generate Invoice &amp; QR</button>
          ${inv ? `<button class="btn" id="btn-copy-inv">${state.copyFlash === 'inv' ? 'Copied URI ✓' : 'Copy Pay URI'}</button>` : ''}
        </div>
        ${state.invoiceError ? `<div class="pill pill-rose mb-8">${esc(state.invoiceError)}</div>` : ''}
        ${
          inv
            ? `
          <div class="qr-card">
            <div class="qr-box">${state.invoiceQrSvg}</div>
            <div style="min-width:0;width:100%">
              <div style="font-size:12px;margin-bottom:5px"><strong>${esc(inv.netAmountFormatted)} ${esc(inv.tokenSymbol)}</strong> <span style="color:var(--text-dim)">(max relayer fee ${esc(inv.maxRelayerFeeFormatted)} ${esc(inv.tokenSymbol)})</span></div>
              <div class="panel-note mono truncate">Pool: ${esc(shortAddr(inv.hinkalPool, 10, 6))}</div>
              <div class="panel-note mono truncate">Invoice: ${esc(shortAddr(inv.invoiceId, 12, 6))}</div>
              <div class="panel-note mono truncate">Note Comm: ${esc(shortAddr(inv.encryptedNoteCommitment, 12, 6))}</div>
              <div class="panel-note mono truncate">Stealth Rcpt: ${esc(shortAddr(inv.stealthReceiptHash, 12, 6))}</div>
              <div class="panel-note">Expires: ${esc(inv.expiresAtIso.slice(0, 19).replace('T', ' '))} UTC</div>
            </div>
          </div>
          <div class="mt-8">
            <div class="panel-note mb-8">Payment URI (encoded in scannable QR above)</div>
            <pre class="codebox">${esc(inv.uri)}</pre>
          </div>`
            : ''
        }
      </section>
    </div>
  `;
}

function renderViewingKeyTab(): string {
  const pkg = state.vkPackage;
  const ver = state.vkVerifyResult;

  return `
    <div class="grid-equal">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Issuer — AES-256-GCM Selective Disclosure</h2>
          <span class="pill pill-emerald">Web Crypto Native</span>
        </div>
        <div class="form-row">
          <div>
            <label class="field-lbl" for="vk-amount">Amount (${esc(state.vkRecord.tokenSymbol)})</label>
            <input id="vk-amount" type="text" value="${esc(state.vkRecord.amount)}" />
          </div>
          <div>
            <label class="field-lbl" for="vk-auditor">Auditor Label</label>
            <input id="vk-auditor" type="text" value="${esc(state.vkRecord.auditorLabel)}" />
          </div>
        </div>
        <div class="form-row">
          <div>
            <label class="field-lbl" for="vk-memo">Private Memo (toggle to redact)</label>
            <input id="vk-memo" type="text" value="${esc(state.vkRecord.memo)}" />
          </div>
          <div>
            <label class="field-lbl" for="vk-stealth">Recipient Stealth Ref</label>
            <input id="vk-stealth" type="text" value="${esc(state.vkRecord.recipientStealth)}" />
          </div>
        </div>
        <div class="panel-note">Select fields to disclose to auditor (unchecked fields are NEVER encrypted inside this package):</div>
        <div class="toggle-grid">
          ${ALL_DISCLOSABLE_FIELDS.map(
            (f) => `<label class="toggle-chip">
              <input type="checkbox" class="vk-field-cb" data-field="${esc(f)}" ${state.vkSelectedFields.has(f) ? 'checked' : ''} />
              <span class="mono truncate">${esc(f)}</span>
            </label>`,
          ).join('')}
        </div>
        <div class="btn-row mb-8">
          <button class="btn btn-primary" id="btn-mint-vk">Encrypt &amp; Mint Viewing Key</button>
          ${state.vkString ? `<button class="btn" id="btn-copy-vk">${state.copyFlash === 'vk' ? 'Copied Key ✓' : 'Copy Viewing Key'}</button>` : ''}
        </div>
        ${
          pkg
            ? `
          <div class="panel-note mb-8">Exported Viewing Key (<span class="mono">sdk1:</span> 256-bit key) &amp; On-Chain SHA-256 Anchor:</div>
          <pre class="codebox mb-8">VIEWING_KEY: ${esc(state.vkString)}
SHA256_COMMITMENT: ${esc(pkg.sha256Commitment)}
IV (96-bit): ${esc(pkg.ivBase64Url)}
DISCLOSED (${pkg.disclosedFields.length}/${ALL_DISCLOSABLE_FIELDS.length}): ${esc(pkg.disclosedFields.join(', '))}
CIPHERTEXT: ${esc(pkg.ciphertextBase64Url.slice(0, 72))}…</pre>
          <div class="panel-note">Solidity call (<span class="mono">ShadeDeskTreasury.sol</span>) anchors commitment only — zero plaintext leaks on BSCScan:</div>
          <pre class="codebox">anchorDisclosure(disclosureId, ${esc(shortAddr(pkg.sha256Commitment, 14, 6))}, invoiceRef, auditor)</pre>`
            : ''
        }
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Auditor — Independent Verifier</h2>
          <span class="pill ${ver?.valid ? 'pill-emerald' : 'pill-rose'}">${ver?.valid ? 'VERIFIED ✓' : 'REJECTED ✕'}</span>
        </div>
        <div class="mb-8">
          <label class="field-lbl" for="vk-input-key">Auditor Viewing Key (<span class="mono">sdk1:...</span>)</label>
          <input id="vk-input-key" class="mono" type="text" value="${esc(state.vkInputKey)}" />
        </div>
        <div class="mb-8">
          <label class="field-lbl" for="vk-expected-comm">Expected On-Chain SHA-256 Commitment</label>
          <input id="vk-expected-comm" class="mono" type="text" value="${esc(state.vkExpectedCommitment)}" />
        </div>
        <div class="btn-row mb-8">
          <button class="btn btn-primary" id="btn-verify-vk">Verify &amp; Decrypt</button>
          <button class="btn btn-rose" id="btn-tamper-vk">Simulate Cipher Tamper</button>
          <button class="btn" id="btn-reset-vk">Restore Authentic</button>
        </div>
        ${
          ver
            ? `
          <div class="pool-bar" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:8px">
            <div class="pool-chip">
              <div class="pool-chip-k">SHA-256 Anchor Match</div>
              <div class="pool-chip-v" style="color:${ver.commitmentMatch ? 'var(--emerald)' : 'var(--rose)'}">${ver.commitmentMatch ? 'MATCH ✓' : 'MISMATCH ✕'}</div>
            </div>
            <div class="pool-chip">
              <div class="pool-chip-k">AES-256-GCM Auth Tag</div>
              <div class="pool-chip-v" style="color:${ver.valid ? 'var(--emerald)' : 'var(--rose)'}">${ver.valid ? 'AUTHENTIC ✓' : 'FAILED ✕'}</div>
            </div>
          </div>
          ${
            ver.valid
              ? `<div class="panel-note mb-8">Decrypted Selective-Disclosure Slip (omitted fields remain completely absent):</div>
                 <pre class="codebox mb-8">${esc(JSON.stringify(ver.decryptedPayload, null, 2))}</pre>`
              : `<div class="pill pill-rose mb-8" style="white-space:normal">${esc(ver.error)}</div>`
          }
          <div class="panel-note">Computed Commitment Hash:</div>
          <pre class="codebox">${esc(ver.computedCommitment)}</pre>`
            : ''
        }
      </section>
    </div>
  `;
}

function renderMcpTab(): string {
  const now = Date.now();
  const spent24h = state.guardHandler.ledger
    .filter((e) => e.tsMs >= now - 86_400_000)
    .reduce((acc, e) => acc + e.amount, 0);
  const pct = clampPct(Math.round((spent24h / Math.max(1, state.guardPolicy.dailyCap)) * 100));
  const latestErr = state.guardLog[0]?.jsonRpcError;
  const mcpFilter = state.mcpFilter.trim().toLowerCase();
  const visibleTools = mcpFilter
    ? HINKAL_MCP_TOOLS.filter(
        (t) => t.name.toLowerCase().includes(mcpFilter) || t.category.toLowerCase().includes(mcpFilter),
      )
    : HINKAL_MCP_TOOLS;
  const toolOptions = HINKAL_MCP_TOOLS.map(
    (t) => `<option value="${esc(t.name)}" ${state.mcpToolInput === t.name ? 'selected' : ''}>${esc(t.name)} (${esc(t.category)})</option>`,
  ).join('');
  const configJson = buildMcpClientConfig(state.guardPolicy);

  return `
    <div class="grid-2">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">AI Agent <span class="mono">@hinkal/mcp@0.0.8</span> Firewall Simulator</h2>
          <span class="pill pill-amber">35 Verified Tools</span>
        </div>
        <div class="form-row-3">
          <div>
            <label class="field-lbl" for="pol-pertx">Per-Tx Cap</label>
            <input id="pol-pertx" type="number" min="1" value="${esc(state.guardPolicy.perTxCap)}" />
          </div>
          <div>
            <label class="field-lbl" for="pol-daily">Rolling 24h Cap</label>
            <input id="pol-daily" type="number" min="1" value="${esc(state.guardPolicy.dailyCap)}" />
          </div>
          <div>
            <label class="field-lbl" for="pol-x402">Max x402</label>
            <input id="pol-x402" type="number" min="0.1" step="0.5" value="${esc(state.guardPolicy.maxX402Amount)}" />
          </div>
        </div>
        <div class="bar-group mb-8">
          <div class="bar-label">
            <span>Rolling 24h Agent Spend Ledger</span>
            <span class="mono">${spent24h.toFixed(2)} / ${state.guardPolicy.dailyCap} (${pct}%)</span>
          </div>
          <div class="bar-track"><div class="bar-fill-amber" style="width:${pct}%"></div></div>
        </div>

        <div class="form-row">
          <div>
            <label class="field-lbl" for="mcp-tool">MCP Tool Call</label>
            <select id="mcp-tool">${toolOptions}</select>
          </div>
          <div class="form-row" style="margin-bottom:0">
            <div>
              <label class="field-lbl" for="mcp-token">Token</label>
              <input id="mcp-token" type="text" value="${esc(state.mcpTokenInput)}" />
            </div>
            <div>
              <label class="field-lbl" for="mcp-amount">Amount</label>
              <input id="mcp-amount" type="text" value="${esc(state.mcpAmountInput)}" />
            </div>
          </div>
        </div>
        <div class="form-row-3">
          <div>
            <label class="field-lbl" for="mcp-chain">chainId</label>
            <input id="mcp-chain" type="text" value="${esc(state.mcpChainInput)}" />
          </div>
          <div>
            <label class="field-lbl" for="mcp-source">x402 source</label>
            <select id="mcp-source">
              <option value="private" ${state.mcpSourceInput === 'private' ? 'selected' : ''}>private (default)</option>
              <option value="public" ${state.mcpSourceInput === 'public' ? 'selected' : ''}>public</option>
            </select>
          </div>
          <div style="display:flex;align-items:flex-end;gap:6px">
            <label class="toggle-chip" style="width:100%;justify-content:center">
              <input type="checkbox" id="pol-req-priv" ${state.guardPolicy.requirePrivateSource ? 'checked' : ''} />
              <span>Private only</span>
            </label>
          </div>
        </div>
        <div class="btn-row mb-8" style="gap:5px">
          <button class="btn btn-primary" style="padding:5px 9px;font-size:11.5px" id="btn-eval-mcp">Evaluate Call</button>
          <button class="btn" style="padding:5px 8px;font-size:11.5px" data-preset="safe">Safe 120 USDT</button>
          <button class="btn btn-rose" style="padding:5px 8px;font-size:11.5px" data-preset="overcap">400 Cap</button>
          <button class="btn btn-rose" style="padding:5px 8px;font-size:11.5px" data-preset="key">export_wallet_key</button>
          <button class="btn btn-amber" style="padding:5px 8px;font-size:11.5px" data-preset="x402">x402 0.5</button>
          <button class="btn" style="padding:5px 8px;font-size:11.5px" id="btn-reset-guard">Reset</button>
        </div>

        <div class="log-list" style="max-height:132px">
          ${state.guardLog
            .map(
              (entry) => `<div class="log-item">
                <div style="min-width:0">
                  <strong class="mono">${esc(entry.tool)}</strong>
                  <span style="color:var(--text-dim);font-size:10.5px;margin-left:5px" class="mono">${esc(entry.args)}</span>
                  <div style="color:var(--text-muted);font-size:11px;margin-top:2px">${esc(entry.verdict.reason)}</div>
                </div>
                <span class="pill ${entry.verdict.allowed ? 'pill-emerald' : 'pill-rose'}">${esc(entry.verdict.code)}</span>
              </div>`,
            )
            .join('')}
        </div>
        ${latestErr ? `<div class="mt-8"><div class="panel-note" style="margin-bottom:4px">Latest JSON-RPC 2.0 Rejection Payload</div><pre class="codebox" style="max-height:126px;overflow-y:auto;font-size:10.5px">${esc(latestErr)}</pre></div>` : ''}
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">MCP Config &amp; CLI Reference</h2>
          <button class="btn" id="btn-copy-mcp">${state.copyFlash === 'mcp' ? 'Copied JSON ✓' : 'Copy Config'}</button>
        </div>
        <pre class="codebox mb-8" style="max-height:185px;overflow-y:auto;font-size:10.5px">${esc(configJson)}</pre>
        <div class="panel-note" style="margin-bottom:4px">Node CLI quickstart (real <span class="mono">@hinkal/common@0.4.2</span> + live BSC 56 RPC):</div>
        <pre class="codebox mb-8" style="font-size:10.5px">node cli/shadedesk.mjs verify
node cli/shadedesk.mjs registry
node cli/shadedesk.mjs invoice --amount 250 --token USDT
node cli/shadedesk.mjs payroll --input 10000 --token USDT
node cli/shadedesk.mjs viewing-key
node cli/shadedesk.mjs guard-check --tool private_send --amount 150 --chain 56</pre>
        <div class="panel-head" style="margin-bottom:6px">
          <strong style="font-size:12px">Tool Policy Catalog (${visibleTools.length}/35)</strong>
          <input id="mcp-filter" type="text" placeholder="Filter tools…" value="${esc(state.mcpFilter)}" style="width:150px;padding:4px 8px" />
        </div>
        <div class="token-list" style="max-height:132px">
          ${visibleTools
            .map((t) => {
              const blocked = t.sensitiveSecret || state.guardPolicy.blockedTools.includes(t.name) || (state.guardPolicy.requirePrivateSource && t.category === 'public_wallet' && t.mutatesFunds);
              return `<div class="token-row">
                <div style="min-width:0">
                  <span class="mono" style="font-weight:600">${esc(t.name)}</span>
                  <span style="color:var(--text-dim);font-size:10.5px;margin-left:5px">${esc(t.category)}</span>
                </div>
                <span class="pill ${blocked ? 'pill-rose' : 'pill-emerald'}">${blocked ? 'DENY' : 'ALLOW'}</span>
              </div>`;
            })
            .join('')}
        </div>
      </section>
    </div>
  `;
}

function bindEvents() {
  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab as TabId;
      render();
    });
  });

  // Tab 1
  document.getElementById('token-filter')?.addEventListener('input', (e) => {
    state.tokenFilter = (e.target as HTMLInputElement).value;
    const pos = (e.target as HTMLInputElement).selectionStart ?? state.tokenFilter.length;
    render();
    const el = document.getElementById('token-filter') as HTMLInputElement | null;
    el?.focus();
    el?.setSelectionRange(pos, pos);
  });
  document.getElementById('btn-refresh-live')?.addEventListener('click', async () => {
    state.telemetryLoading = true;
    render();
    state.telemetry = await fetchLiveHinkalBscTelemetry();
    state.telemetryLoading = false;
    render();
  });

  // Tab 2
  document.getElementById('btn-run-payroll')?.addEventListener('click', async () => {
    state.payrollToken = (document.getElementById('pay-token') as HTMLSelectElement).value;
    state.treasuryInput = (document.getElementById('pay-input') as HTMLInputElement).value;
    const rawBps = (document.getElementById('pay-bps') as HTMLInputElement).value.trim();
    state.variableBps = rawBps === '' ? 30 : Number(rawBps);
    state.payrollRecipientsText = (document.getElementById('pay-recipients') as HTMLTextAreaElement).value;
    await computePayroll();
    render();
  });
  document.getElementById('btn-gen-invoice')?.addEventListener('click', async () => {
    state.merchantLabel = (document.getElementById('inv-merchant') as HTMLInputElement).value;
    state.invoiceMemo = (document.getElementById('inv-memo') as HTMLInputElement).value;
    state.invoiceToken = (document.getElementById('inv-token') as HTMLSelectElement).value;
    state.invoiceAmount = (document.getElementById('inv-amount') as HTMLInputElement).value;
    const rawFeeBps = (document.getElementById('inv-bps') as HTMLInputElement).value.trim();
    state.invoiceFeeBps = rawFeeBps === '' ? 50 : Number(rawFeeBps);
    await computeInvoice();
    render();
  });
  document.getElementById('btn-copy-inv')?.addEventListener('click', () => {
    if (state.invoice) copyText(state.invoice.uri, 'inv');
  });

  // Tab 3
  document.querySelectorAll<HTMLInputElement>('.vk-field-cb').forEach((cb) => {
    cb.addEventListener('change', () => {
      const f = cb.dataset.field as DisclosableField;
      if (cb.checked) state.vkSelectedFields.add(f);
      else state.vkSelectedFields.delete(f);
    });
  });
  document.getElementById('btn-mint-vk')?.addEventListener('click', async () => {
    state.vkRecord = {
      ...state.vkRecord,
      amount: (document.getElementById('vk-amount') as HTMLInputElement).value,
      auditorLabel: (document.getElementById('vk-auditor') as HTMLInputElement).value,
      memo: (document.getElementById('vk-memo') as HTMLInputElement).value,
      recipientStealth: (document.getElementById('vk-stealth') as HTMLInputElement).value,
    };
    await mintDisclosure();
    render();
  });
  document.getElementById('btn-copy-vk')?.addEventListener('click', () => {
    copyText(state.vkString, 'vk');
  });
  document.getElementById('btn-verify-vk')?.addEventListener('click', async () => {
    state.vkInputKey = (document.getElementById('vk-input-key') as HTMLInputElement).value;
    state.vkExpectedCommitment = (document.getElementById('vk-expected-comm') as HTMLInputElement).value;
    await runDisclosureVerify(false);
    render();
  });
  document.getElementById('btn-tamper-vk')?.addEventListener('click', async () => {
    state.vkInputKey = (document.getElementById('vk-input-key') as HTMLInputElement).value;
    state.vkExpectedCommitment = (document.getElementById('vk-expected-comm') as HTMLInputElement).value;
    await runDisclosureVerify(true);
    render();
  });
  document.getElementById('btn-reset-vk')?.addEventListener('click', async () => {
    state.vkInputKey = state.vkString;
    state.vkExpectedCommitment = state.vkPackage?.sha256Commitment ?? '';
    await runDisclosureVerify(false);
    render();
  });

  // Tab 4
  const syncPolicy = () => {
    state.guardPolicy.perTxCap = parseFiniteNumOr((document.getElementById('pol-pertx') as HTMLInputElement)?.value ?? '', 250, 1);
    state.guardPolicy.dailyCap = parseFiniteNumOr((document.getElementById('pol-daily') as HTMLInputElement)?.value ?? '', 1000, 1);
    state.guardPolicy.maxX402Amount = parseFiniteNumOr((document.getElementById('pol-x402') as HTMLInputElement)?.value ?? '', 5, 0.1);
    state.guardPolicy.requirePrivateSource = Boolean((document.getElementById('pol-req-priv') as HTMLInputElement)?.checked);
    state.guardHandler.updatePolicy(state.guardPolicy);
  };
  document.getElementById('btn-eval-mcp')?.addEventListener('click', () => {
    syncPolicy();
    state.mcpToolInput = (document.getElementById('mcp-tool') as HTMLSelectElement).value;
    state.mcpTokenInput = (document.getElementById('mcp-token') as HTMLInputElement).value;
    state.mcpAmountInput = (document.getElementById('mcp-amount') as HTMLInputElement).value;
    state.mcpChainInput = (document.getElementById('mcp-chain') as HTMLInputElement).value;
    state.mcpSourceInput = (document.getElementById('mcp-source') as HTMLSelectElement).value;
    const args: Record<string, unknown> = {
      chainId: state.mcpChainInput.trim(),
      token: state.mcpTokenInput.trim(),
    };
    if (state.mcpToolInput === 'complete_x402_request') {
      args.maxAmount = state.mcpAmountInput.trim();
      args.source = state.mcpSourceInput;
    } else if (state.mcpToolInput !== 'export_wallet_key' && state.mcpToolInput !== 'get_contract_addresses') {
      args.amount = state.mcpAmountInput.trim();
    }
    runGuardScenario(state.mcpToolInput, args);
    render();
  });
  document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncPolicy();
      const p = btn.dataset.preset;
      if (p === 'safe') runGuardScenario('private_send', { chainId: 56, token: 'USDT', amount: 120 });
      if (p === 'overcap') runGuardScenario('private_send', { chainId: 56, token: 'USDT', amount: 400 });
      if (p === 'key') runGuardScenario('export_wallet_key', {});
      if (p === 'x402') runGuardScenario('complete_x402_request', { chainId: 56, token: 'USDC', maxAmount: 0.5 });
      render();
    });
  });
  document.getElementById('btn-reset-guard')?.addEventListener('click', () => {
    syncPolicy();
    resetGuardHandler();
    render();
  });
  document.getElementById('btn-copy-mcp')?.addEventListener('click', () => {
    copyText(buildMcpClientConfig(state.guardPolicy), 'mcp');
  });
  document.getElementById('mcp-filter')?.addEventListener('input', (e) => {
    state.mcpFilter = (e.target as HTMLInputElement).value;
    const pos = (e.target as HTMLInputElement).selectionStart ?? state.mcpFilter.length;
    render();
    const el = document.getElementById('mcp-filter') as HTMLInputElement | null;
    el?.focus();
    el?.setSelectionRange(pos, pos);
  });
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;
  const t = state.telemetry;

  const content =
    state.activeTab === 'registry'
      ? renderRegistryTab()
      : state.activeTab === 'payroll'
        ? renderPayrollTab()
        : state.activeTab === 'viewing'
          ? renderViewingKeyTab()
          : renderMcpTab();

  root.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          ${logoSvg()}
          <div>
            <h1 class="brand-title">
              ShadeDesk BNB
              <span class="pill pill-emerald"><span class="dot"></span>BSC 56 · Hinkal Live</span>
            </h1>
            <p class="brand-sub">Shielded payroll, stealth merchant checkout, viewing-key disclosure &amp; <span class="mono">@hinkal/mcp</span> agent firewall</p>
          </div>
        </div>
        <div class="status-group">
          <span class="pill mono">${t ? `#${t.blockNumber.toLocaleString()} · ${esc(t.gasPriceGwei)} gwei` : 'Syncing BSC…'}</span>
          <a class="pill" href="https://github.com/wwwaang3/shadedesk-bnb" target="_blank" rel="noreferrer">GitHub ↗</a>
        </div>
      </header>

      <nav class="tabs" role="tablist" aria-label="ShadeDesk sections">
        <button class="tab-btn ${state.activeTab === 'registry' ? 'active' : ''}" data-tab="registry" role="tab">
          <span class="tab-idx">01</span> Hinkal BSC Registry
        </button>
        <button class="tab-btn ${state.activeTab === 'payroll' ? 'active' : ''}" data-tab="payroll" role="tab">
          <span class="tab-idx">02</span> Private Payroll &amp; Checkout
        </button>
        <button class="tab-btn ${state.activeTab === 'viewing' ? 'active' : ''}" data-tab="viewing" role="tab">
          <span class="tab-idx">03</span> Viewing-Key Disclosure
        </button>
        <button class="tab-btn ${state.activeTab === 'mcp' ? 'active' : ''}" data-tab="mcp" role="tab">
          <span class="tab-idx">04</span> @hinkal/mcp Guard &amp; CLI
        </button>
      </nav>

      <main>${content}</main>

      <footer class="footer">
        <span>Powered by official <span class="mono">@hinkal/common@0.4.2</span> deployments &amp; <span class="mono">@hinkal/mcp@0.0.8</span> tool catalog · ShadeDeskTreasury.sol (40 Foundry tests · 7×256 fuzz)</span>
        <span>Live mainnet reads on BSC (56); payroll notes, QR checkout, viewing keys &amp; MCP firewall run locally in-browser</span>
      </footer>
    </div>
  `;

  bindEvents();
}

render();
void seedInitialState();
fetchLiveHinkalBscTelemetry().then((data) => {
  state.telemetry = data;
  state.telemetryLoading = false;
  render();
});
