// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title ShadeDeskTreasury
/// @notice Privacy-preserving treasury, merchant checkout invoice router,
///         viewing-key selective-disclosure attestation registry, and AI-agent
///         spend policy guard engineered for Hinkal Protocol on BNB Chain (56).
contract ShadeDeskTreasury {
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant MAX_CONFIGURABLE_RELAYER_BPS = 1_000; // 10% hard ceiling
    /// @notice Mirrors live HinkalHelper.MAX_LEAVES_PD() on BNB Chain (56).
    uint256 public constant MAX_PAYROLL_NOTES_PER_BATCH = 100;
    uint256 public constant ROLLING_WINDOW = 1 days;

    /// @notice Verified Hinkal Protocol pool on BNB Chain (56).
    address public immutable hinkalPool;
    /// @notice Verified HinkalHelper contract on BNB Chain (56).
    address public immutable hinkalHelper;

    address public owner;
    address public pendingOwner;
    bool public paused;
    uint256 public maxGlobalRelayerBps;

    uint256 private _lock = 1;

    struct Invoice {
        address issuer;
        address token;
        uint256 netAmount;
        uint256 maxRelayerFee;
        bytes32 encryptedNoteCommitment;
        bytes32 stealthReceiptHash;
        uint64 expiresAt;
        bool settled;
        bool cancelled;
        bool released;
    }

    struct PayrollBatch {
        address payer;
        address token;
        uint256 totalNet;
        uint256 relayerFee;
        uint32 noteCount;
        bytes32 batchRoot;
        uint64 executedAt;
    }

    struct DisclosureAttestation {
        address issuer;
        address auditor;
        bytes32 sha256Commitment;
        bytes32 referenceId;
        uint64 anchoredAt;
        bool revoked;
    }

    struct AgentPolicy {
        bool active;
        uint256 perTxCap;
        uint256 dailyCap;
        uint256 windowStart;
        uint256 spentInWindow;
    }

    mapping(bytes32 => Invoice) public invoices;
    mapping(bytes32 => bytes32) public invoiceSettlementCommitments;
    mapping(bytes32 => PayrollBatch) public payrollBatches;
    mapping(bytes32 => bool) public payrollBatchReleased;
    mapping(bytes32 => bool) public usedNullifiers;
    mapping(bytes32 => DisclosureAttestation) public disclosures;
    mapping(address => AgentPolicy) public agentPolicies;
    mapping(address => mapping(address => bool)) public agentAllowedTokens;
    mapping(address => mapping(bytes32 => bool)) public agentAllowedActions;
    mapping(bytes32 => bool) public usedIntentCommitments;
    mapping(address => uint256) public escrowedTokenBalance;

    event OwnershipTransferStarted(address indexed previousOwner, address indexed newOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event Paused(address indexed account);
    event Unpaused(address indexed account);
    event MaxGlobalRelayerBpsUpdated(uint256 oldBps, uint256 newBps);
    event ExcessTokensRescued(address indexed token, address indexed recipient, uint256 amount);
    event ExcessNativeRescued(address indexed recipient, uint256 amount);

    event InvoiceCreated(
        bytes32 indexed invoiceId,
        address indexed issuer,
        address indexed token,
        uint256 netAmount,
        uint256 maxRelayerFee,
        bytes32 encryptedNoteCommitment,
        bytes32 stealthReceiptHash,
        uint64 expiresAt
    );
    event InvoiceCancelled(bytes32 indexed invoiceId, address indexed issuer);
    event InvoiceSettled(
        bytes32 indexed invoiceId,
        address indexed payer,
        address indexed token,
        bytes32 nullifier,
        bytes32 settlementCommitment,
        uint256 netAmount,
        uint256 relayerFee,
        address relayer
    );
    event InvoiceEscrowReleased(bytes32 indexed invoiceId, address indexed recipient, uint256 amount);

    event PayrollBatchExecuted(
        bytes32 indexed batchId,
        address indexed payer,
        address indexed token,
        uint256 totalNet,
        uint256 relayerFee,
        uint32 noteCount,
        bytes32 batchRoot,
        address relayer
    );
    event PayrollBatchReleased(bytes32 indexed batchId, address indexed recipient, uint256 amount);

    event DisclosureAnchored(
        bytes32 indexed disclosureId,
        address indexed issuer,
        address indexed auditor,
        bytes32 sha256Commitment,
        bytes32 referenceId
    );
    event DisclosureRevoked(bytes32 indexed disclosureId, address indexed revoker);

    event AgentPolicyConfigured(
        address indexed agent,
        bool active,
        uint256 perTxCap,
        uint256 dailyCap
    );
    event AgentTokenPermissionUpdated(address indexed agent, address indexed token, bool allowed);
    event AgentActionPermissionUpdated(address indexed agent, bytes32 indexed actionHash, bool allowed);
    event AgentSpendAuthorized(
        address indexed agent,
        address indexed token,
        uint256 amount,
        bytes32 indexed actionHash,
        bytes32 intentCommitment,
        uint256 windowSpentAfter
    );

    error Unauthorized();
    error ZeroAddress();
    error ZeroValue();
    error Reentrancy();
    error InvalidBps();
    error InvalidExpiry();
    error InvoiceAlreadyExists();
    error InvoiceNotFound();
    error InvoiceAlreadySettled();
    error InvoiceAlreadyCancelled();
    error InvoiceNotSettled();
    error InvoiceAlreadyReleased();
    error InvoiceExpired();
    error RelayerFeeExceeded();
    error NullifierAlreadyUsed();
    error BatchAlreadyExists();
    error BatchNotFound();
    error BatchAlreadyReleased();
    error InvalidBatchSize();
    error ArrayLengthMismatch();
    error DisclosureAlreadyExists();
    error DisclosureNotFound();
    error DisclosureAlreadyRevoked();
    error InvalidAgentCaps();
    error IntentAlreadyUsed();
    error AgentSpendDenied(string reason);
    error TransferFailed();
    error InsufficientReceivedAmount();
    error ContractPaused();
    error InvalidToken();
    error InvalidRecipient();
    error InsufficientSurplus();

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    modifier whenNotPaused() {
        if (paused) revert ContractPaused();
        _;
    }

    modifier nonReentrant() {
        if (_lock != 1) revert Reentrancy();
        _lock = 2;
        _;
        _lock = 1;
    }

    constructor(
        address _hinkalPool,
        address _hinkalHelper,
        uint256 _maxGlobalRelayerBps
    ) {
        if (_hinkalPool == address(0) || _hinkalHelper == address(0)) revert ZeroAddress();
        if (_maxGlobalRelayerBps > MAX_CONFIGURABLE_RELAYER_BPS) revert InvalidBps();
        hinkalPool = _hinkalPool;
        hinkalHelper = _hinkalHelper;
        maxGlobalRelayerBps = _maxGlobalRelayerBps;
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    function acceptOwnership() external {
        if (msg.sender != pendingOwner || pendingOwner == address(0)) revert Unauthorized();
        address prevOwner = owner;
        owner = pendingOwner;
        pendingOwner = address(0);
        emit OwnershipTransferred(prevOwner, owner);
    }

    function cancelOwnershipTransfer() external onlyOwner {
        pendingOwner = address(0);
        emit OwnershipTransferStarted(owner, address(0));
    }

    function pause() external onlyOwner {
        paused = true;
        emit Paused(msg.sender);
    }

    function unpause() external onlyOwner {
        paused = false;
        emit Unpaused(msg.sender);
    }

    function setMaxGlobalRelayerBps(uint256 newBps) external onlyOwner {
        if (newBps > MAX_CONFIGURABLE_RELAYER_BPS) revert InvalidBps();
        emit MaxGlobalRelayerBpsUpdated(maxGlobalRelayerBps, newBps);
        maxGlobalRelayerBps = newBps;
    }

    function rescueExcessTokens(address token, address recipient, uint256 amount) external onlyOwner nonReentrant {
        if (token == address(0) || recipient == address(0)) revert ZeroAddress();
        if (recipient == address(this)) revert InvalidRecipient();
        if (amount == 0) revert ZeroValue();
        if (token.code.length == 0) revert InvalidToken();

        uint256 bal = _balanceOf(token, address(this));
        uint256 reserved = escrowedTokenBalance[token];
        if (bal <= reserved || amount > bal - reserved) revert InsufficientSurplus();

        _safeTransfer(token, recipient, amount);
        emit ExcessTokensRescued(token, recipient, amount);
    }

    function rescueExcessNative(address payable recipient, uint256 amount) external onlyOwner nonReentrant {
        if (recipient == address(0)) revert ZeroAddress();
        if (recipient == address(this)) revert InvalidRecipient();
        if (amount == 0) revert ZeroValue();
        if (amount > address(this).balance) revert InsufficientSurplus();

        (bool ok,) = recipient.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit ExcessNativeRescued(recipient, amount);
    }

    // -------------------------------------------------------------------------
    // 1. Shielded Merchant Checkout Invoices
    // -------------------------------------------------------------------------

    function createInvoice(
        bytes32 invoiceId,
        address token,
        uint256 netAmount,
        uint256 maxRelayerFee,
        bytes32 encryptedNoteCommitment,
        bytes32 stealthReceiptHash,
        uint64 expiresAt
    ) external whenNotPaused {
        if (invoiceId == bytes32(0) || encryptedNoteCommitment == bytes32(0) || stealthReceiptHash == bytes32(0)) {
            revert ZeroValue();
        }
        if (token == address(0)) revert ZeroAddress();
        if (token.code.length == 0) revert InvalidToken();
        if (netAmount == 0) revert ZeroValue();
        if (expiresAt <= block.timestamp) revert InvalidExpiry();
        if (invoices[invoiceId].issuer != address(0)) revert InvoiceAlreadyExists();
        if (maxRelayerFee > _maxBpsFee(netAmount, maxGlobalRelayerBps)) revert RelayerFeeExceeded();

        invoices[invoiceId] = Invoice({
            issuer: msg.sender,
            token: token,
            netAmount: netAmount,
            maxRelayerFee: maxRelayerFee,
            encryptedNoteCommitment: encryptedNoteCommitment,
            stealthReceiptHash: stealthReceiptHash,
            expiresAt: expiresAt,
            settled: false,
            cancelled: false,
            released: false
        });

        emit InvoiceCreated(
            invoiceId,
            msg.sender,
            token,
            netAmount,
            maxRelayerFee,
            encryptedNoteCommitment,
            stealthReceiptHash,
            expiresAt
        );
    }

    function cancelInvoice(bytes32 invoiceId) external {
        Invoice storage inv = invoices[invoiceId];
        if (inv.issuer == address(0)) revert InvoiceNotFound();
        if (msg.sender != inv.issuer && msg.sender != owner) revert Unauthorized();
        if (inv.settled) revert InvoiceAlreadySettled();
        if (inv.cancelled) revert InvoiceAlreadyCancelled();
        inv.cancelled = true;
        emit InvoiceCancelled(invoiceId, msg.sender);
    }

    function settleInvoice(
        bytes32 invoiceId,
        bytes32 nullifier,
        bytes32 settlementCommitment,
        uint256 relayerFee,
        address relayer
    ) external nonReentrant whenNotPaused {
        Invoice storage inv = invoices[invoiceId];
        if (inv.issuer == address(0)) revert InvoiceNotFound();
        if (inv.settled) revert InvoiceAlreadySettled();
        if (inv.cancelled) revert InvoiceAlreadyCancelled();
        if (block.timestamp > inv.expiresAt) revert InvoiceExpired();
        if (nullifier == bytes32(0) || settlementCommitment == bytes32(0)) revert ZeroValue();
        if (usedNullifiers[nullifier]) revert NullifierAlreadyUsed();
        if (relayerFee > inv.maxRelayerFee) revert RelayerFeeExceeded();
        if (relayerFee > 0) {
            if (relayer == address(0)) revert ZeroAddress();
            if (relayer == address(this)) revert InvalidRecipient();
        }

        // Checks-Effects-Interactions: commit state before external token calls.
        inv.settled = true;
        usedNullifiers[nullifier] = true;
        invoiceSettlementCommitments[invoiceId] = settlementCommitment;
        escrowedTokenBalance[inv.token] += inv.netAmount;

        uint256 balBefore = _balanceOf(inv.token, address(this));
        _safeTransferFrom(inv.token, msg.sender, address(this), inv.netAmount);
        uint256 received = _balanceOf(inv.token, address(this)) - balBefore;
        if (received < inv.netAmount) revert InsufficientReceivedAmount();

        if (relayerFee > 0) {
            if (relayer != msg.sender) {
                uint256 relayerBefore = _balanceOf(inv.token, relayer);
                _safeTransferFrom(inv.token, msg.sender, relayer, relayerFee);
                uint256 relayerReceived = _balanceOf(inv.token, relayer) - relayerBefore;
                if (relayerReceived < relayerFee) revert InsufficientReceivedAmount();
            } else {
                _safeTransferFrom(inv.token, msg.sender, relayer, relayerFee);
            }
        }

        emit InvoiceSettled(
            invoiceId,
            msg.sender,
            inv.token,
            nullifier,
            settlementCommitment,
            inv.netAmount,
            relayerFee,
            relayer
        );
    }

    function releaseInvoiceEscrow(bytes32 invoiceId, address recipient) external nonReentrant {
        Invoice storage inv = invoices[invoiceId];
        if (inv.issuer == address(0)) revert InvoiceNotFound();
        if (msg.sender != inv.issuer && msg.sender != owner) revert Unauthorized();
        if (!inv.settled) revert InvoiceNotSettled();
        if (inv.released) revert InvoiceAlreadyReleased();
        if (recipient == address(0)) revert ZeroAddress();
        if (recipient == address(this)) revert InvalidRecipient();

        inv.released = true;
        escrowedTokenBalance[inv.token] -= inv.netAmount;
        _safeTransfer(inv.token, recipient, inv.netAmount);

        emit InvoiceEscrowReleased(invoiceId, recipient, inv.netAmount);
    }

    function verifyStealthReceipt(bytes32 invoiceId, bytes32 expectedHash) external view returns (bool) {
        Invoice storage inv = invoices[invoiceId];
        return inv.issuer != address(0) && inv.stealthReceiptHash == expectedHash;
    }

    // -------------------------------------------------------------------------
    // 2. Shielded Batch Payroll Router
    // -------------------------------------------------------------------------

    function executePayrollBatch(
        bytes32 batchId,
        address token,
        uint256[] calldata amounts,
        bytes32[] calldata noteCommitments,
        bytes32[] calldata nullifiers,
        uint256 maxRelayerFee,
        uint256 relayerFee,
        address relayer
    ) external nonReentrant whenNotPaused {
        if (batchId == bytes32(0)) revert ZeroValue();
        if (token == address(0)) revert ZeroAddress();
        if (token.code.length == 0) revert InvalidToken();
        if (payrollBatches[batchId].payer != address(0)) revert BatchAlreadyExists();

        uint256 n = amounts.length;
        if (n == 0 || n > MAX_PAYROLL_NOTES_PER_BATCH) revert InvalidBatchSize();
        if (noteCommitments.length != n || nullifiers.length != n) revert ArrayLengthMismatch();

        uint256 totalNet = 0;
        bytes32 rollingRoot = keccak256(abi.encode("SHADEDESK_PAYROLL_V1", block.chainid, address(this), batchId, token));

        for (uint256 i = 0; i < n; ) {
            uint256 amt = amounts[i];
            bytes32 comm = noteCommitments[i];
            bytes32 nul = nullifiers[i];
            if (amt == 0 || comm == bytes32(0) || nul == bytes32(0)) revert ZeroValue();
            if (usedNullifiers[nul]) revert NullifierAlreadyUsed();

            usedNullifiers[nul] = true;
            totalNet += amt;
            rollingRoot = keccak256(abi.encode(rollingRoot, i, amt, comm, nul));
            unchecked {
                ++i;
            }
        }

        if (relayerFee > maxRelayerFee) revert RelayerFeeExceeded();
        if (relayerFee > _maxBpsFee(totalNet, maxGlobalRelayerBps)) revert RelayerFeeExceeded();
        if (relayerFee > 0) {
            if (relayer == address(0)) revert ZeroAddress();
            if (relayer == address(this)) revert InvalidRecipient();
        }

        payrollBatches[batchId] = PayrollBatch({
            payer: msg.sender,
            token: token,
            totalNet: totalNet,
            relayerFee: relayerFee,
            noteCount: uint32(n),
            batchRoot: rollingRoot,
            executedAt: uint64(block.timestamp)
        });
        escrowedTokenBalance[token] += totalNet;

        uint256 balBefore = _balanceOf(token, address(this));
        _safeTransferFrom(token, msg.sender, address(this), totalNet);
        uint256 received = _balanceOf(token, address(this)) - balBefore;
        if (received < totalNet) revert InsufficientReceivedAmount();

        if (relayerFee > 0) {
            if (relayer != msg.sender) {
                uint256 relayerBefore = _balanceOf(token, relayer);
                _safeTransferFrom(token, msg.sender, relayer, relayerFee);
                uint256 relayerReceived = _balanceOf(token, relayer) - relayerBefore;
                if (relayerReceived < relayerFee) revert InsufficientReceivedAmount();
            } else {
                _safeTransferFrom(token, msg.sender, relayer, relayerFee);
            }
        }

        emit PayrollBatchExecuted(
            batchId,
            msg.sender,
            token,
            totalNet,
            relayerFee,
            uint32(n),
            rollingRoot,
            relayer
        );
    }

    function releasePayrollBatch(bytes32 batchId, address recipient) external nonReentrant {
        PayrollBatch storage batch = payrollBatches[batchId];
        if (batch.payer == address(0)) revert BatchNotFound();
        if (msg.sender != batch.payer && msg.sender != owner) revert Unauthorized();
        if (payrollBatchReleased[batchId]) revert BatchAlreadyReleased();
        if (recipient == address(0)) revert ZeroAddress();
        if (recipient == address(this)) revert InvalidRecipient();

        payrollBatchReleased[batchId] = true;
        escrowedTokenBalance[batch.token] -= batch.totalNet;
        _safeTransfer(batch.token, recipient, batch.totalNet);

        emit PayrollBatchReleased(batchId, recipient, batch.totalNet);
    }

    // -------------------------------------------------------------------------
    // 3. Viewing-Key Selective-Disclosure Attestation Registry
    // -------------------------------------------------------------------------

    function anchorDisclosure(
        bytes32 disclosureId,
        bytes32 sha256Commitment,
        bytes32 referenceId,
        address auditor
    ) external whenNotPaused {
        if (disclosureId == bytes32(0) || sha256Commitment == bytes32(0)) revert ZeroValue();
        if (auditor == address(0)) revert ZeroAddress();
        if (disclosures[disclosureId].issuer != address(0)) revert DisclosureAlreadyExists();

        disclosures[disclosureId] = DisclosureAttestation({
            issuer: msg.sender,
            auditor: auditor,
            sha256Commitment: sha256Commitment,
            referenceId: referenceId,
            anchoredAt: uint64(block.timestamp),
            revoked: false
        });

        emit DisclosureAnchored(disclosureId, msg.sender, auditor, sha256Commitment, referenceId);
    }

    function revokeDisclosure(bytes32 disclosureId) external {
        DisclosureAttestation storage d = disclosures[disclosureId];
        if (d.issuer == address(0)) revert DisclosureNotFound();
        if (msg.sender != d.issuer && msg.sender != owner) revert Unauthorized();
        if (d.revoked) revert DisclosureAlreadyRevoked();
        d.revoked = true;
        emit DisclosureRevoked(disclosureId, msg.sender);
    }

    function verifyDisclosure(
        bytes32 disclosureId,
        bytes32 expectedSha256Commitment
    ) external view returns (bool valid, address auditor, bool revoked) {
        DisclosureAttestation storage d = disclosures[disclosureId];
        if (d.issuer == address(0)) return (false, address(0), false);
        bool matches = d.sha256Commitment == expectedSha256Commitment;
        return (matches && !d.revoked, d.auditor, d.revoked);
    }

    // -------------------------------------------------------------------------
    // 4. AI-Agent Shielded Spend Policy Guard (@hinkal/mcp Mirror)
    // -------------------------------------------------------------------------

    function configureAgentPolicy(
        address agent,
        bool active,
        uint256 perTxCap,
        uint256 dailyCap,
        address[] calldata allowedTokens,
        bytes32[] calldata allowedActions
    ) external onlyOwner {
        if (agent == address(0)) revert ZeroAddress();
        if (perTxCap > dailyCap) revert InvalidAgentCaps();

        AgentPolicy storage p = agentPolicies[agent];
        p.active = active;
        p.perTxCap = perTxCap;
        p.dailyCap = dailyCap;
        if (p.windowStart == 0) {
            p.windowStart = block.timestamp;
        }

        for (uint256 i = 0; i < allowedTokens.length; ) {
            address tok = allowedTokens[i];
            if (tok == address(0)) revert ZeroAddress();
            agentAllowedTokens[agent][tok] = true;
            emit AgentTokenPermissionUpdated(agent, tok, true);
            unchecked {
                ++i;
            }
        }

        for (uint256 i = 0; i < allowedActions.length; ) {
            bytes32 act = allowedActions[i];
            if (act == bytes32(0)) revert ZeroValue();
            agentAllowedActions[agent][act] = true;
            emit AgentActionPermissionUpdated(agent, act, true);
            unchecked {
                ++i;
            }
        }

        emit AgentPolicyConfigured(agent, active, perTxCap, dailyCap);
    }

    function setAgentTokenAllowed(address agent, address token, bool allowed) external onlyOwner {
        if (agent == address(0) || token == address(0)) revert ZeroAddress();
        agentAllowedTokens[agent][token] = allowed;
        emit AgentTokenPermissionUpdated(agent, token, allowed);
    }

    function setAgentActionAllowed(address agent, bytes32 actionHash, bool allowed) external onlyOwner {
        if (agent == address(0)) revert ZeroAddress();
        if (actionHash == bytes32(0)) revert ZeroValue();
        agentAllowedActions[agent][actionHash] = allowed;
        emit AgentActionPermissionUpdated(agent, actionHash, allowed);
    }

    function checkAgentSpend(
        address agent,
        address token,
        uint256 amount,
        bytes32 actionHash
    ) public view returns (bool allowed, string memory reason) {
        AgentPolicy storage p = agentPolicies[agent];
        if (!p.active) return (false, "AGENT_INACTIVE");
        if (amount == 0) return (false, "ZERO_AMOUNT");
        if (!agentAllowedTokens[agent][token]) return (false, "TOKEN_NOT_ALLOWED");
        if (!agentAllowedActions[agent][actionHash]) return (false, "ACTION_NOT_ALLOWED");
        if (amount > p.perTxCap) return (false, "PER_TX_CAP_EXCEEDED");

        uint256 spent = (block.timestamp >= p.windowStart && block.timestamp - p.windowStart >= ROLLING_WINDOW)
            ? 0
            : p.spentInWindow;
        if (spent > p.dailyCap || amount > p.dailyCap - spent) return (false, "DAILY_CAP_EXCEEDED");
        return (true, "ALLOWED");
    }

    function authorizeAgentSpend(
        address agent,
        address token,
        uint256 amount,
        bytes32 actionHash,
        bytes32 intentCommitment
    ) external whenNotPaused returns (uint256 windowSpentAfter) {
        if (msg.sender != owner && msg.sender != agent) revert Unauthorized();
        if (intentCommitment == bytes32(0)) revert ZeroValue();

        bytes32 scopedIntent = keccak256(abi.encode(block.chainid, address(this), agent, intentCommitment));
        if (usedIntentCommitments[scopedIntent]) revert IntentAlreadyUsed();

        (bool allowed, string memory reason) = checkAgentSpend(agent, token, amount, actionHash);
        if (!allowed) revert AgentSpendDenied(reason);

        AgentPolicy storage p = agentPolicies[agent];
        if (block.timestamp >= p.windowStart && block.timestamp - p.windowStart >= ROLLING_WINDOW) {
            p.windowStart = block.timestamp;
            p.spentInWindow = 0;
        }
        p.spentInWindow += amount;
        usedIntentCommitments[scopedIntent] = true;

        emit AgentSpendAuthorized(agent, token, amount, actionHash, intentCommitment, p.spentInWindow);
        return p.spentInWindow;
    }

    // -------------------------------------------------------------------------
    // Internal Math & Safe ERC-20 Helpers
    // -------------------------------------------------------------------------

    function _maxBpsFee(uint256 amount, uint256 bps) private pure returns (uint256) {
        if (bps == 0 || amount == 0) return 0;
        // Exact floor(amount * bps / BPS_DENOMINATOR) without overflow for bps <= 1_000.
        return (amount / BPS_DENOMINATOR) * bps + ((amount % BPS_DENOMINATOR) * bps) / BPS_DENOMINATOR;
    }

    function _balanceOf(address token, address account) private view returns (uint256) {
        if (token.code.length == 0) revert InvalidToken();
        (bool ok, bytes memory data) = token.staticcall(abi.encodeWithSelector(0x70a08231, account));
        if (!ok || data.length < 32) revert TransferFailed();
        return abi.decode(data, (uint256));
    }

    function _safeTransferFrom(address token, address from, address to, uint256 amount) private {
        if (token.code.length == 0) revert InvalidToken();
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(0x23b872dd, from, to, amount));
        if (!ok || (data.length != 0 && (data.length != 32 || !abi.decode(data, (bool))))) revert TransferFailed();
    }

    function _safeTransfer(address token, address to, uint256 amount) private {
        if (token.code.length == 0) revert InvalidToken();
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(0xa9059cbb, to, amount));
        if (!ok || (data.length != 0 && (data.length != 32 || !abi.decode(data, (bool))))) revert TransferFailed();
    }
}
