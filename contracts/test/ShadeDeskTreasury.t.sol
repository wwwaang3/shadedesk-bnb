// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ShadeDeskTreasury} from "../src/ShadeDeskTreasury.sol";
import {TestBase} from "./TestBase.sol";

contract MockERC20 {
    string public name;
    string public symbol;
    uint8 public immutable decimals = 18;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    constructor(string memory _name, string memory _symbol) {
        name = _name;
        symbol = _symbol;
    }

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) public virtual returns (bool) {
        require(balanceOf[msg.sender] >= amount, "INSUFFICIENT");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) public virtual returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        require(allowed >= amount, "ALLOWANCE");
        require(balanceOf[from] >= amount, "INSUFFICIENT");
        allowance[from][msg.sender] = allowed - amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract ReentrantERC20 is MockERC20 {
    ShadeDeskTreasury public target;
    bytes32 public attackInvoiceId;
    bytes32 public attackBatchId;
    bool public armed;
    bool public armPayroll;
    bool public reentrancyBlocked;

    constructor() MockERC20("Reentrant", "REENT") {}

    function arm(ShadeDeskTreasury _target, bytes32 _invoiceId) external {
        target = _target;
        attackInvoiceId = _invoiceId;
        armed = true;
        armPayroll = false;
    }

    function armBatch(ShadeDeskTreasury _target, bytes32 _batchId) external {
        target = _target;
        attackBatchId = _batchId;
        armed = true;
        armPayroll = true;
    }

    function transferFrom(address from, address to, uint256 amount) public override returns (bool) {
        bool ok = super.transferFrom(from, to, amount);
        if (armed) {
            armed = false;
            if (armPayroll) {
                uint256[] memory amts = new uint256[](1);
                amts[0] = 1 ether;
                bytes32[] memory comms = new bytes32[](1);
                comms[0] = keccak256("rc");
                bytes32[] memory nuls = new bytes32[](1);
                nuls[0] = keccak256("rn");
                try target.executePayrollBatch(
                    attackBatchId,
                    address(this),
                    amts,
                    comms,
                    nuls,
                    0,
                    0,
                    address(0)
                ) {
                    reentrancyBlocked = false;
                } catch {
                    reentrancyBlocked = true;
                }
            } else {
                try target.settleInvoice(
                    attackInvoiceId,
                    keccak256("reent-nullifier"),
                    keccak256("reent-comm"),
                    0,
                    address(0)
                ) {
                    reentrancyBlocked = false;
                } catch {
                    reentrancyBlocked = true;
                }
            }
        }
        return ok;
    }
}

contract FeeOnTransferERC20 is MockERC20 {
    uint256 public feeBps;
    address public exemptRecipient;

    constructor(uint256 _feeBps) MockERC20("FeeToken", "FEE") {
        feeBps = _feeBps;
    }

    function setExemptRecipient(address addr) external {
        exemptRecipient = addr;
    }

    function transferFrom(address from, address to, uint256 amount) public override returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        require(allowed >= amount, "ALLOWANCE");
        require(balanceOf[from] >= amount, "INSUFFICIENT");
        allowance[from][msg.sender] = allowed - amount;
        balanceOf[from] -= amount;
        uint256 fee = to == exemptRecipient ? 0 : (amount * feeBps) / 10_000;
        balanceOf[to] += amount - fee;
        return true;
    }
}

contract VoidReturnERC20 {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external {
        allowance[msg.sender][spender] = amount;
    }

    function transfer(address to, uint256 amount) external {
        require(balanceOf[msg.sender] >= amount, "INSUFFICIENT");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
    }

    function transferFrom(address from, address to, uint256 amount) external {
        require(allowance[from][msg.sender] >= amount, "ALLOWANCE");
        require(balanceOf[from] >= amount, "INSUFFICIENT");
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
    }
}

contract FalseReturnERC20 is MockERC20 {
    constructor() MockERC20("False", "FLS") {}

    function transferFrom(address, address, uint256) public pure override returns (bool) {
        return false;
    }
}

contract MalformedReturnERC20 {
    mapping(address => uint256) public balanceOf;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function transferFrom(address, address, uint256) external pure {
        assembly {
            mstore8(0, 1)
            return(0, 1)
        }
    }
}

contract NonPayableRecipient {}

contract PayableRecipient {
    uint256 public received;
    receive() external payable {
        received += msg.value;
    }
}

contract ShadeDeskTreasuryTest is TestBase {
    // Verified live Hinkal BNB Chain (56) addresses from @hinkal/common@0.4.2
    address constant HINKAL_BSC_POOL = 0x7cb60446d7635C68EDf1c568cac74A1f98c1Cfa4;
    address constant HINKAL_BSC_HELPER = 0x22EC8949E47795E01A8e42D60f7681075071fD95;
    uint256 constant DEFAULT_MAX_BPS = 300; // 3%

    address merchant = address(0x1111);
    address payer = address(0x2222);
    address relayer = address(0x3333);
    address auditor = address(0x4444);
    address agent = address(0x5555);
    address recipient = address(0x6666);

    bytes32 constant ACT_PRIVATE_SEND = keccak256("private_send");
    bytes32 constant ACT_PRIVATE_TRANSFER = keccak256("private_transfer");
    bytes32 constant ACT_EXPORT_KEY = keccak256("export_wallet_key");

    ShadeDeskTreasury treasury;
    MockERC20 usdt;
    MockERC20 usdc;

    function setUp() public {
        vm.warp(1_760_000_000);
        treasury = new ShadeDeskTreasury(HINKAL_BSC_POOL, HINKAL_BSC_HELPER, DEFAULT_MAX_BPS);
        usdt = new MockERC20("Tether USD", "USDT");
        usdc = new MockERC20("USD Coin", "USDC");
        usdt.mint(payer, 1_000_000 ether);
        usdc.mint(payer, 1_000_000 ether);
        vm.prank(payer);
        usdt.approve(address(treasury), type(uint256).max);
        vm.prank(payer);
        usdc.approve(address(treasury), type(uint256).max);
    }

    // 1
    function test_ConstructorStoresVerifiedHinkalAddresses() public view {
        assertEq(treasury.hinkalPool(), HINKAL_BSC_POOL);
        assertEq(treasury.hinkalHelper(), HINKAL_BSC_HELPER);
        assertEq(treasury.maxGlobalRelayerBps(), DEFAULT_MAX_BPS);
        assertEq(treasury.MAX_PAYROLL_NOTES_PER_BATCH(), 100);
    }

    // 2
    function test_ConstructorRejectsZeroAddressesAndHighBps() public {
        vm.expectRevert(ShadeDeskTreasury.ZeroAddress.selector);
        new ShadeDeskTreasury(address(0), HINKAL_BSC_HELPER, 100);
        vm.expectRevert(ShadeDeskTreasury.InvalidBps.selector);
        new ShadeDeskTreasury(HINKAL_BSC_POOL, HINKAL_BSC_HELPER, 1_001);
    }

    // 3
    function test_OwnershipAndBpsGovernance() public {
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.Unauthorized.selector);
        treasury.setMaxGlobalRelayerBps(200);

        treasury.setMaxGlobalRelayerBps(500);
        assertEq(treasury.maxGlobalRelayerBps(), 500);

        // Two-step ownership: owner does not change until pendingOwner accepts.
        treasury.transferOwnership(merchant);
        assertEq(treasury.owner(), address(this));
        assertEq(treasury.pendingOwner(), merchant);

        vm.prank(merchant);
        treasury.acceptOwnership();
        assertEq(treasury.owner(), merchant);
        assertEq(treasury.pendingOwner(), address(0));
    }

    // 4
    function test_CreateAndSettleInvoiceConservesBalances() public {
        bytes32 invId = keccak256("inv-001");
        bytes32 noteComm = keccak256("note-001");
        bytes32 stealth = keccak256("stealth-001");
        uint256 net = 2_500 ether;
        uint256 maxFee = 50 ether; // 2%
        uint256 fee = 12 ether;

        vm.prank(merchant);
        treasury.createInvoice(invId, address(usdt), net, maxFee, noteComm, stealth, uint64(block.timestamp + 3600));

        assertTrue(treasury.verifyStealthReceipt(invId, stealth));
        assertFalse(treasury.verifyStealthReceipt(invId, keccak256("wrong")));

        uint256 payerBefore = usdt.balanceOf(payer);
        vm.prank(payer);
        treasury.settleInvoice(invId, keccak256("nul-001"), keccak256("settle-001"), fee, relayer);

        assertEq(usdt.balanceOf(address(treasury)), net);
        assertEq(treasury.escrowedTokenBalance(address(usdt)), net);
        assertEq(usdt.balanceOf(relayer), fee);
        assertEq(payerBefore - usdt.balanceOf(payer), net + fee);
    }

    // 5
    function test_ReleaseInvoiceEscrowOnlyIssuerOrOwner() public {
        bytes32 invId = keccak256("inv-release");
        vm.prank(merchant);
        treasury.createInvoice(
            invId,
            address(usdt),
            500 ether,
            10 ether,
            keccak256("n"),
            keccak256("s"),
            uint64(block.timestamp + 3600)
        );
        vm.prank(payer);
        treasury.settleInvoice(invId, keccak256("nul-r"), keccak256("sc-r"), 2 ether, relayer);

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.Unauthorized.selector);
        treasury.releaseInvoiceEscrow(invId, recipient);

        vm.prank(merchant);
        treasury.releaseInvoiceEscrow(invId, recipient);
        assertEq(usdt.balanceOf(recipient), 500 ether);
        assertEq(treasury.escrowedTokenBalance(address(usdt)), 0);

        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.InvoiceAlreadyReleased.selector);
        treasury.releaseInvoiceEscrow(invId, recipient);
    }

    // 6
    function test_InvoiceRejectsRelayerFeeAboveCap() public {
        bytes32 invId = keccak256("inv-fee");
        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.RelayerFeeExceeded.selector);
        treasury.createInvoice(
            invId,
            address(usdt),
            1_000 ether,
            31 ether, // > 3%
            keccak256("n"),
            keccak256("s"),
            uint64(block.timestamp + 100)
        );

        vm.prank(merchant);
        treasury.createInvoice(
            invId,
            address(usdt),
            1_000 ether,
            10 ether,
            keccak256("n"),
            keccak256("s"),
            uint64(block.timestamp + 100)
        );
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.RelayerFeeExceeded.selector);
        treasury.settleInvoice(invId, keccak256("nul-f"), keccak256("sc-f"), 11 ether, relayer);
    }

    // 7
    function test_InvoiceRejectsExpiryAndCancellationAndDoubleSettle() public {
        bytes32 invId = keccak256("inv-exp");
        vm.prank(merchant);
        treasury.createInvoice(
            invId,
            address(usdt),
            100 ether,
            1 ether,
            keccak256("n"),
            keccak256("s"),
            uint64(block.timestamp + 60)
        );
        vm.warp(block.timestamp + 61);
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.InvoiceExpired.selector);
        treasury.settleInvoice(invId, keccak256("nul-e"), keccak256("sc-e"), 0, address(0));

        bytes32 inv2 = keccak256("inv-cancel");
        vm.prank(merchant);
        treasury.createInvoice(
            inv2,
            address(usdt),
            100 ether,
            1 ether,
            keccak256("n2"),
            keccak256("s2"),
            uint64(block.timestamp + 600)
        );
        vm.prank(merchant);
        treasury.cancelInvoice(inv2);
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.InvoiceAlreadyCancelled.selector);
        treasury.settleInvoice(inv2, keccak256("nul-c"), keccak256("sc-c"), 0, address(0));
    }

    // 8
    function test_NullifierReplayBlockedAcrossInvoices() public {
        bytes32 sharedNul = keccak256("shared-nullifier");
        vm.prank(merchant);
        treasury.createInvoice(
            keccak256("inv-a"),
            address(usdt),
            100 ether,
            1 ether,
            keccak256("na"),
            keccak256("sa"),
            uint64(block.timestamp + 600)
        );
        vm.prank(merchant);
        treasury.createInvoice(
            keccak256("inv-b"),
            address(usdt),
            100 ether,
            1 ether,
            keccak256("nb"),
            keccak256("sb"),
            uint64(block.timestamp + 600)
        );
        vm.prank(payer);
        treasury.settleInvoice(keccak256("inv-a"), sharedNul, keccak256("sca"), 0, address(0));
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.NullifierAlreadyUsed.selector);
        treasury.settleInvoice(keccak256("inv-b"), sharedNul, keccak256("scb"), 0, address(0));
    }

    // 9
    function test_InvoiceReentrancyProtection() public {
        ReentrantERC20 evil = new ReentrantERC20();
        evil.mint(payer, 1_000 ether);
        vm.prank(payer);
        evil.approve(address(treasury), type(uint256).max);

        bytes32 invId = keccak256("inv-reent");
        vm.prank(merchant);
        treasury.createInvoice(
            invId,
            address(evil),
            100 ether,
            0,
            keccak256("nr"),
            keccak256("sr"),
            uint64(block.timestamp + 600)
        );
        evil.arm(treasury, invId);

        vm.prank(payer);
        treasury.settleInvoice(invId, keccak256("nul-reent"), keccak256("sc-reent"), 0, address(0));

        assertTrue(evil.reentrancyBlocked(), "reentrancy must be blocked");
        assertEq(evil.balanceOf(address(treasury)), 100 ether);
    }

    // 10
    function test_ExecutePayrollBatchConservesTotal() public {
        uint256[] memory amounts = new uint256[](3);
        amounts[0] = 1_500 ether;
        amounts[1] = 2_250 ether;
        amounts[2] = 750 ether;
        bytes32[] memory comms = new bytes32[](3);
        comms[0] = keccak256("c0");
        comms[1] = keccak256("c1");
        comms[2] = keccak256("c2");
        bytes32[] memory nuls = new bytes32[](3);
        nuls[0] = keccak256("n0");
        nuls[1] = keccak256("n1");
        nuls[2] = keccak256("n2");

        uint256 beforePayer = usdt.balanceOf(payer);
        vm.prank(payer);
        treasury.executePayrollBatch(
            keccak256("batch-01"),
            address(usdt),
            amounts,
            comms,
            nuls,
            50 ether,
            15 ether,
            relayer
        );

        assertEq(usdt.balanceOf(address(treasury)), 4_500 ether);
        assertEq(usdt.balanceOf(relayer), 15 ether);
        assertEq(beforePayer - usdt.balanceOf(payer), 4_515 ether);
        (,, uint256 totalNet, uint256 fee, uint32 count,,) = treasury.payrollBatches(keccak256("batch-01"));
        assertEq(totalNet, 4_500 ether);
        assertEq(fee, 15 ether);
        assertEq(uint256(count), 3);
    }

    // 11
    function test_PayrollBatchRejectsDuplicateNullifierAndOversize() public {
        uint256[] memory amounts = new uint256[](2);
        amounts[0] = 100 ether;
        amounts[1] = 100 ether;
        bytes32[] memory comms = new bytes32[](2);
        comms[0] = keccak256("c0");
        comms[1] = keccak256("c1");
        bytes32[] memory dupNuls = new bytes32[](2);
        dupNuls[0] = keccak256("same");
        dupNuls[1] = keccak256("same");

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.NullifierAlreadyUsed.selector);
        treasury.executePayrollBatch(keccak256("b-dup"), address(usdt), amounts, comms, dupNuls, 10 ether, 0, address(0));

        uint256[] memory big = new uint256[](101);
        bytes32[] memory bigC = new bytes32[](101);
        bytes32[] memory bigN = new bytes32[](101);
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.InvalidBatchSize.selector);
        treasury.executePayrollBatch(keccak256("b-big"), address(usdt), big, bigC, bigN, 0, 0, address(0));
    }

    // 12
    function test_PayrollBatchRejectsMismatchAndFeeExceeded() public {
        uint256[] memory amounts = new uint256[](2);
        amounts[0] = 100 ether;
        amounts[1] = 100 ether;
        bytes32[] memory shortComms = new bytes32[](1);
        shortComms[0] = keccak256("c0");
        bytes32[] memory nuls = new bytes32[](2);
        nuls[0] = keccak256("n0");
        nuls[1] = keccak256("n1");

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.ArrayLengthMismatch.selector);
        treasury.executePayrollBatch(keccak256("b-mis"), address(usdt), amounts, shortComms, nuls, 10 ether, 0, address(0));

        bytes32[] memory comms = new bytes32[](2);
        comms[0] = keccak256("c0");
        comms[1] = keccak256("c1");
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.RelayerFeeExceeded.selector);
        treasury.executePayrollBatch(keccak256("b-fee"), address(usdt), amounts, comms, nuls, 10 ether, 7 ether, relayer);
    }

    // 13
    function test_ViewingKeyAnchorVerifyAndRevoke() public {
        bytes32 dId = keccak256("disc-001");
        bytes32 sha = sha256(abi.encodePacked("encrypted-auditor-bundle-v1"));
        vm.prank(merchant);
        treasury.anchorDisclosure(dId, sha, keccak256("inv-001"), auditor);

        (bool valid, address aud, bool revoked) = treasury.verifyDisclosure(dId, sha);
        assertTrue(valid);
        assertEq(aud, auditor);
        assertFalse(revoked);

        (bool wrongValid,,) = treasury.verifyDisclosure(dId, sha256("tampered"));
        assertFalse(wrongValid);

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.Unauthorized.selector);
        treasury.revokeDisclosure(dId);

        vm.prank(merchant);
        treasury.revokeDisclosure(dId);
        (bool afterRevoke,, bool isRevoked) = treasury.verifyDisclosure(dId, sha);
        assertFalse(afterRevoke);
        assertTrue(isRevoked);
    }

    // 14
    function test_ViewingKeyRejectsDuplicatesAndZeroHash() public {
        bytes32 dId = keccak256("disc-dup");
        bytes32 refId = keccak256("ref");
        bytes32 c1 = sha256("ok");
        bytes32 c2 = sha256("ok2");

        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.ZeroValue.selector);
        treasury.anchorDisclosure(dId, bytes32(0), refId, auditor);

        vm.prank(merchant);
        treasury.anchorDisclosure(dId, c1, refId, auditor);

        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.DisclosureAlreadyExists.selector);
        treasury.anchorDisclosure(dId, c2, refId, auditor);
    }

    function _setupDefaultAgent() internal {
        address[] memory tokens = new address[](1);
        tokens[0] = address(usdt);
        bytes32[] memory actions = new bytes32[](2);
        actions[0] = ACT_PRIVATE_SEND;
        actions[1] = ACT_PRIVATE_TRANSFER;
        treasury.configureAgentPolicy(agent, true, 500 ether, 1_200 ether, tokens, actions);
    }

    // 15
    function test_AgentPolicyAllowsWithinCapsAndTracksRollingWindow() public {
        _setupDefaultAgent();

        vm.prank(agent);
        uint256 spent1 = treasury.authorizeAgentSpend(agent, address(usdt), 500 ether, ACT_PRIVATE_SEND, keccak256("i1"));
        assertEq(spent1, 500 ether);

        vm.prank(agent);
        uint256 spent2 = treasury.authorizeAgentSpend(agent, address(usdt), 400 ether, ACT_PRIVATE_TRANSFER, keccak256("i2"));
        assertEq(spent2, 900 ether);

        (bool allowed, string memory reason) = treasury.checkAgentSpend(agent, address(usdt), 400 ether, ACT_PRIVATE_SEND);
        assertFalse(allowed);
        assertEq(reason, "DAILY_CAP_EXCEEDED");

        // Warp 24h -> rolling window resets
        vm.warp(block.timestamp + 1 days);
        (bool allowedAfter, string memory reasonAfter) = treasury.checkAgentSpend(agent, address(usdt), 400 ether, ACT_PRIVATE_SEND);
        assertTrue(allowedAfter);
        assertEq(reasonAfter, "ALLOWED");

        vm.prank(agent);
        uint256 spent3 = treasury.authorizeAgentSpend(agent, address(usdt), 400 ether, ACT_PRIVATE_SEND, keccak256("i3"));
        assertEq(spent3, 400 ether);
    }

    // 16
    function test_AgentPolicyBlocksPerTxCapTokenActionAndReplay() public {
        _setupDefaultAgent();

        (bool okCap, string memory rCap) = treasury.checkAgentSpend(agent, address(usdt), 501 ether, ACT_PRIVATE_SEND);
        assertFalse(okCap);
        assertEq(rCap, "PER_TX_CAP_EXCEEDED");

        (bool okTok, string memory rTok) = treasury.checkAgentSpend(agent, address(usdc), 10 ether, ACT_PRIVATE_SEND);
        assertFalse(okTok);
        assertEq(rTok, "TOKEN_NOT_ALLOWED");

        (bool okAct, string memory rAct) = treasury.checkAgentSpend(agent, address(usdt), 10 ether, ACT_EXPORT_KEY);
        assertFalse(okAct);
        assertEq(rAct, "ACTION_NOT_ALLOWED");

        vm.prank(agent);
        treasury.authorizeAgentSpend(agent, address(usdt), 50 ether, ACT_PRIVATE_SEND, keccak256("i-replay"));
        vm.prank(agent);
        vm.expectRevert(ShadeDeskTreasury.IntentAlreadyUsed.selector);
        treasury.authorizeAgentSpend(agent, address(usdt), 50 ether, ACT_PRIVATE_SEND, keccak256("i-replay"));
    }

    // 17
    function test_AgentUnauthorizedAndInactiveDenied() public {
        _setupDefaultAgent();
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.Unauthorized.selector);
        treasury.authorizeAgentSpend(agent, address(usdt), 10 ether, ACT_PRIVATE_SEND, keccak256("i-unauth"));

        address[] memory emptyToks = new address[](0);
        bytes32[] memory emptyActs = new bytes32[](0);
        treasury.configureAgentPolicy(agent, false, 500 ether, 1_200 ether, emptyToks, emptyActs);
        (bool ok, string memory reason) = treasury.checkAgentSpend(agent, address(usdt), 10 ether, ACT_PRIVATE_SEND);
        assertFalse(ok);
        assertEq(reason, "AGENT_INACTIVE");
    }

    // 18
    function test_AgentRejectsInvalidCapsAndRevokeToken() public {
        address[] memory tokens = new address[](0);
        bytes32[] memory actions = new bytes32[](0);
        vm.expectRevert(ShadeDeskTreasury.InvalidAgentCaps.selector);
        treasury.configureAgentPolicy(agent, true, 1_000 ether, 500 ether, tokens, actions);

        _setupDefaultAgent();
        treasury.setAgentTokenAllowed(agent, address(usdt), false);
        (bool ok, string memory reason) = treasury.checkAgentSpend(agent, address(usdt), 10 ether, ACT_PRIVATE_SEND);
        assertFalse(ok);
        assertEq(reason, "TOKEN_NOT_ALLOWED");
    }

    // 19 (256-run fuzz)
    function testFuzz_InvoiceFeeBound(uint256 netAmount, uint256 fee) public {
        vm.assume(netAmount >= 1_000 && netAmount <= 100_000 ether);
        uint256 maxAllowed = (netAmount * DEFAULT_MAX_BPS) / 10_000;
        bytes32 invId = keccak256(abi.encodePacked("fuzz-inv", netAmount, fee));
        usdt.mint(payer, netAmount + maxAllowed);

        if (fee > maxAllowed) {
            vm.prank(merchant);
            vm.expectRevert(ShadeDeskTreasury.RelayerFeeExceeded.selector);
            treasury.createInvoice(
                invId,
                address(usdt),
                netAmount,
                fee,
                keccak256("fn"),
                keccak256("fs"),
                uint64(block.timestamp + 3600)
            );
        } else {
            vm.prank(merchant);
            treasury.createInvoice(
                invId,
                address(usdt),
                netAmount,
                fee,
                keccak256("fn"),
                keccak256("fs"),
                uint64(block.timestamp + 3600)
            );
            uint256 pBefore = usdt.balanceOf(payer);
            vm.prank(payer);
            treasury.settleInvoice(
                invId,
                keccak256(abi.encodePacked("fnul", netAmount, fee)),
                keccak256("fsc"),
                fee,
                fee > 0 ? relayer : address(0)
            );
            assertEq(pBefore - usdt.balanceOf(payer), netAmount + fee);
            assertEq(usdt.balanceOf(address(treasury)), netAmount);
        }
    }

    // 20 (256-run fuzz)
    function testFuzz_PayrollConservation(uint256 a0, uint256 a1, uint256 feeBps) public {
        vm.assume(a0 >= 1 && a0 <= 10_000 ether);
        vm.assume(a1 >= 1 && a1 <= 10_000 ether);
        vm.assume(feeBps <= DEFAULT_MAX_BPS);
        uint256 total = a0 + a1;
        uint256 fee = (total * feeBps) / 10_000;

        uint256[] memory amounts = new uint256[](2);
        amounts[0] = a0;
        amounts[1] = a1;
        bytes32[] memory comms = new bytes32[](2);
        comms[0] = keccak256(abi.encodePacked("fc0", a0));
        comms[1] = keccak256(abi.encodePacked("fc1", a1));
        bytes32[] memory nuls = new bytes32[](2);
        nuls[0] = keccak256(abi.encodePacked("fn0", a0, a1, feeBps));
        nuls[1] = keccak256(abi.encodePacked("fn1", a0, a1, feeBps));

        uint256 pBefore = usdt.balanceOf(payer);
        uint256 tBefore = usdt.balanceOf(address(treasury));
        uint256 rBefore = usdt.balanceOf(relayer);

        vm.prank(payer);
        treasury.executePayrollBatch(
            keccak256(abi.encodePacked("fb", a0, a1, feeBps)),
            address(usdt),
            amounts,
            comms,
            nuls,
            fee,
            fee,
            fee > 0 ? relayer : address(0)
        );

        assertEq(usdt.balanceOf(address(treasury)) - tBefore, total);
        assertEq(usdt.balanceOf(relayer) - rBefore, fee);
        assertEq(pBefore - usdt.balanceOf(payer), total + fee);
    }

    // 21 (256-run fuzz)
    function testFuzz_AgentRollingCap(uint256 firstAmt, uint256 secondAmt) public {
        vm.assume(firstAmt >= 1 && firstAmt <= 1_000 ether);
        vm.assume(secondAmt >= 1 && secondAmt <= 1_000 ether);
        address[] memory tokens = new address[](1);
        tokens[0] = address(usdt);
        bytes32[] memory actions = new bytes32[](1);
        actions[0] = ACT_PRIVATE_SEND;
        uint256 perTx = 500 ether;
        uint256 daily = 800 ether;
        treasury.configureAgentPolicy(agent, true, perTx, daily, tokens, actions);

        if (firstAmt <= perTx) {
            vm.prank(agent);
            treasury.authorizeAgentSpend(agent, address(usdt), firstAmt, ACT_PRIVATE_SEND, keccak256(abi.encodePacked("fa1", firstAmt)));
            (bool ok,) = treasury.checkAgentSpend(agent, address(usdt), secondAmt, ACT_PRIVATE_SEND);
            bool expected = (secondAmt <= perTx) && (firstAmt + secondAmt <= daily);
            assertTrue(ok == expected, "rolling cap mismatch");
        } else {
            (bool ok,) = treasury.checkAgentSpend(agent, address(usdt), firstAmt, ACT_PRIVATE_SEND);
            assertFalse(ok);
        }
    }

    // 22 (256-run fuzz)
    function testFuzz_DisclosureCommitmentVerification(bytes32 salt, bytes32 wrongSalt) public {
        vm.assume(salt != bytes32(0) && wrongSalt != salt);
        bytes32 dId = keccak256(abi.encodePacked("fd", salt));
        bytes32 comm = sha256(abi.encodePacked(salt));
        bytes32 wrongComm = sha256(abi.encodePacked(wrongSalt));
        vm.prank(merchant);
        treasury.anchorDisclosure(dId, comm, keccak256("ref"), auditor);
        (bool ok,,) = treasury.verifyDisclosure(dId, comm);
        (bool bad,,) = treasury.verifyDisclosure(dId, wrongComm);
        assertTrue(ok);
        assertFalse(bad);
    }

    // 23
    function test_PauseBlocksEntriesAndAllowsExits() public {
        bytes32 invSettled = keccak256("inv-pause-settled");
        bytes32 invOpen = keccak256("inv-pause-open");
        bytes32 dId = keccak256("disc-pause");
        _setupDefaultAgent();

        vm.prank(merchant);
        treasury.createInvoice(invSettled, address(usdt), 100 ether, 1 ether, keccak256("n1"), keccak256("s1"), uint64(block.timestamp + 600));
        vm.prank(payer);
        treasury.settleInvoice(invSettled, keccak256("nul-p1"), keccak256("sc-p1"), 0, address(0));
        vm.prank(merchant);
        treasury.createInvoice(invOpen, address(usdt), 100 ether, 1 ether, keccak256("n2"), keccak256("s2"), uint64(block.timestamp + 600));
        bytes32 pHash = sha256("p");
        vm.prank(merchant);
        treasury.anchorDisclosure(dId, pHash, keccak256("ref"), auditor);

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.Unauthorized.selector);
        treasury.pause();

        treasury.pause();
        assertTrue(treasury.paused());

        // New state-changing entrypoints blocked
        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.ContractPaused.selector);
        treasury.createInvoice(keccak256("inv-new"), address(usdt), 10 ether, 0, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.ContractPaused.selector);
        treasury.settleInvoice(invOpen, keccak256("nul-p2"), keccak256("sc-p2"), 0, address(0));

        uint256[] memory amts = new uint256[](1);
        amts[0] = 10 ether;
        bytes32[] memory cs = new bytes32[](1);
        cs[0] = keccak256("c");
        bytes32[] memory ns = new bytes32[](1);
        ns[0] = keccak256("n");
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.ContractPaused.selector);
        treasury.executePayrollBatch(keccak256("b-p"), address(usdt), amts, cs, ns, 0, 0, address(0));

        bytes32 xHash = sha256("x");
        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.ContractPaused.selector);
        treasury.anchorDisclosure(keccak256("d-p"), xHash, keccak256("r"), auditor);

        vm.prank(agent);
        vm.expectRevert(ShadeDeskTreasury.ContractPaused.selector);
        treasury.authorizeAgentSpend(agent, address(usdt), 10 ether, ACT_PRIVATE_SEND, keccak256("i-p"));

        // Safe exits & revocations STILL work while paused
        vm.prank(merchant);
        treasury.cancelInvoice(invOpen);
        vm.prank(merchant);
        treasury.releaseInvoiceEscrow(invSettled, recipient);
        assertEq(usdt.balanceOf(recipient), 100 ether);
        vm.prank(merchant);
        treasury.revokeDisclosure(dId);

        treasury.unpause();
        assertFalse(treasury.paused());
        vm.prank(agent);
        assertEq(treasury.authorizeAgentSpend(agent, address(usdt), 10 ether, ACT_PRIVATE_SEND, keccak256("i-unpaused")), 10 ether);
    }

    // 24
    function test_ReleasePayrollBatchAndDoubleReleaseBlocked() public {
        uint256[] memory amts = new uint256[](2);
        amts[0] = 300 ether;
        amts[1] = 200 ether;
        bytes32[] memory cs = new bytes32[](2);
        cs[0] = keccak256("pc0");
        cs[1] = keccak256("pc1");
        bytes32[] memory ns = new bytes32[](2);
        ns[0] = keccak256("pn0");
        ns[1] = keccak256("pn1");
        bytes32 bId = keccak256("batch-rel");

        vm.expectRevert(ShadeDeskTreasury.BatchNotFound.selector);
        treasury.releasePayrollBatch(bId, recipient);

        vm.prank(payer);
        treasury.executePayrollBatch(bId, address(usdt), amts, cs, ns, 10 ether, 5 ether, relayer);
        assertEq(treasury.escrowedTokenBalance(address(usdt)), 500 ether);

        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.Unauthorized.selector);
        treasury.releasePayrollBatch(bId, recipient);

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.InvalidRecipient.selector);
        treasury.releasePayrollBatch(bId, address(treasury));

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.ZeroAddress.selector);
        treasury.releasePayrollBatch(bId, address(0));

        vm.prank(payer);
        treasury.releasePayrollBatch(bId, recipient);
        assertEq(usdt.balanceOf(recipient), 500 ether);
        assertEq(treasury.escrowedTokenBalance(address(usdt)), 0);
        assertTrue(treasury.payrollBatchReleased(bId));

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.BatchAlreadyReleased.selector);
        treasury.releasePayrollBatch(bId, recipient);
    }

    // 25
    function test_InvoiceRejectsEOATokenAndSelfRecipients() public {
        address eoa = address(0x9999);
        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.InvalidToken.selector);
        treasury.createInvoice(keccak256("inv-eoa"), eoa, 100 ether, 0, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));

        bytes32 invId = keccak256("inv-self-rel");
        vm.prank(merchant);
        treasury.createInvoice(invId, address(usdt), 100 ether, 2 ether, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.InvalidRecipient.selector);
        treasury.settleInvoice(invId, keccak256("nul-sr"), keccak256("sc-sr"), 1 ether, address(treasury));

        vm.prank(payer);
        treasury.settleInvoice(invId, keccak256("nul-sr"), keccak256("sc-sr"), 0, address(0));

        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.InvalidRecipient.selector);
        treasury.releaseInvoiceEscrow(invId, address(treasury));
    }

    // 26
    function test_FeeOnTransferTokenRejectedOnInvoiceAndRelayer() public {
        FeeOnTransferERC20 fot = new FeeOnTransferERC20(100); // 1% transfer fee
        fot.mint(payer, 10_000 ether);
        vm.prank(payer);
        fot.approve(address(treasury), type(uint256).max);

        bytes32 inv1 = keccak256("inv-fot1");
        vm.prank(merchant);
        treasury.createInvoice(inv1, address(fot), 100 ether, 2 ether, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.InsufficientReceivedAmount.selector);
        treasury.settleInvoice(inv1, keccak256("nul-f1"), keccak256("sc-f1"), 0, address(0));

        // Even if treasury is fee-exempt, taxing the relayer transfer reverts.
        fot.setExemptRecipient(address(treasury));
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.InsufficientReceivedAmount.selector);
        treasury.settleInvoice(inv1, keccak256("nul-f1"), keccak256("sc-f1"), 1 ether, relayer);
    }

    // 27
    function test_NonStandardERC20NoReturnAndBadReturns() public {
        VoidReturnERC20 voidTok = new VoidReturnERC20();
        voidTok.mint(payer, 1_000 ether);
        vm.prank(payer);
        voidTok.approve(address(treasury), type(uint256).max);

        bytes32 invV = keccak256("inv-void");
        vm.prank(merchant);
        treasury.createInvoice(invV, address(voidTok), 100 ether, 0, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));
        vm.prank(payer);
        treasury.settleInvoice(invV, keccak256("nul-v"), keccak256("sc-v"), 0, address(0));
        vm.prank(merchant);
        treasury.releaseInvoiceEscrow(invV, recipient);
        assertEq(voidTok.balanceOf(recipient), 100 ether);

        FalseReturnERC20 falseTok = new FalseReturnERC20();
        falseTok.mint(payer, 1_000 ether);
        vm.prank(payer);
        falseTok.approve(address(treasury), type(uint256).max);
        bytes32 invF = keccak256("inv-false");
        vm.prank(merchant);
        treasury.createInvoice(invF, address(falseTok), 100 ether, 0, keccak256("nf"), keccak256("sf"), uint64(block.timestamp + 600));
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.TransferFailed.selector);
        treasury.settleInvoice(invF, keccak256("nul-fls"), keccak256("sc-fls"), 0, address(0));

        MalformedReturnERC20 badTok = new MalformedReturnERC20();
        badTok.mint(payer, 1_000 ether);
        bytes32 invB = keccak256("inv-bad");
        vm.prank(merchant);
        treasury.createInvoice(invB, address(badTok), 100 ether, 0, keccak256("nb"), keccak256("sb"), uint64(block.timestamp + 600));
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.TransferFailed.selector);
        treasury.settleInvoice(invB, keccak256("nul-bad"), keccak256("sc-bad"), 0, address(0));
    }

    // 28
    function test_PayrollReentrancyProtection() public {
        ReentrantERC20 evil = new ReentrantERC20();
        evil.mint(payer, 1_000 ether);
        vm.prank(payer);
        evil.approve(address(treasury), type(uint256).max);

        uint256[] memory amts = new uint256[](1);
        amts[0] = 50 ether;
        bytes32[] memory cs = new bytes32[](1);
        cs[0] = keccak256("c-evil");
        bytes32[] memory ns = new bytes32[](1);
        ns[0] = keccak256("n-evil");
        evil.armBatch(treasury, keccak256("reent-batch"));

        vm.prank(payer);
        treasury.executePayrollBatch(keccak256("ok-batch"), address(evil), amts, cs, ns, 0, 0, address(0));
        assertTrue(evil.reentrancyBlocked(), "payroll reentrancy must be blocked");
        assertEq(evil.balanceOf(address(treasury)), 50 ether);
    }

    // 29
    function test_SelfRelayInvoiceAndPayrollSucceed() public {
        bytes32 invId = keccak256("inv-self-relay");
        vm.prank(merchant);
        treasury.createInvoice(invId, address(usdt), 100 ether, 2 ether, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));
        vm.prank(payer);
        treasury.settleInvoice(invId, keccak256("nul-self-r"), keccak256("sc-self-r"), 1 ether, payer);
        assertEq(usdt.balanceOf(address(treasury)), 100 ether);

        uint256[] memory amts = new uint256[](1);
        amts[0] = 100 ether;
        bytes32[] memory cs = new bytes32[](1);
        cs[0] = keccak256("cs");
        bytes32[] memory ns = new bytes32[](1);
        ns[0] = keccak256("ns");
        vm.prank(payer);
        treasury.executePayrollBatch(keccak256("b-self-r"), address(usdt), amts, cs, ns, 2 ether, 1 ether, payer);
        assertEq(usdt.balanceOf(address(treasury)), 200 ether);
    }

    // 30
    function test_RescueExcessTokensProtectsEscrow() public {
        bytes32 invId = keccak256("inv-esc");
        vm.prank(merchant);
        treasury.createInvoice(invId, address(usdt), 100 ether, 0, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));
        vm.prank(payer);
        treasury.settleInvoice(invId, keccak256("nul-esc"), keccak256("sc-esc"), 0, address(0));

        // Donate 25 surplus tokens directly
        usdt.mint(address(treasury), 25 ether);

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.Unauthorized.selector);
        treasury.rescueExcessTokens(address(usdt), recipient, 10 ether);

        vm.expectRevert(ShadeDeskTreasury.InsufficientSurplus.selector);
        treasury.rescueExcessTokens(address(usdt), recipient, 26 ether);

        vm.expectRevert(ShadeDeskTreasury.InvalidRecipient.selector);
        treasury.rescueExcessTokens(address(usdt), address(treasury), 10 ether);

        treasury.rescueExcessTokens(address(usdt), recipient, 25 ether);
        assertEq(usdt.balanceOf(recipient), 25 ether);
        assertEq(usdt.balanceOf(address(treasury)), 100 ether);
        assertEq(treasury.escrowedTokenBalance(address(usdt)), 100 ether);
    }

    // 31
    function test_RescueExcessNativeAndNonPayableRecipient() public {
        vm.deal(address(treasury), 2 ether);
        NonPayableRecipient np = new NonPayableRecipient();
        PayableRecipient okRec = new PayableRecipient();

        vm.expectRevert(ShadeDeskTreasury.TransferFailed.selector);
        treasury.rescueExcessNative(payable(address(np)), 1 ether);

        vm.expectRevert(ShadeDeskTreasury.InsufficientSurplus.selector);
        treasury.rescueExcessNative(payable(address(okRec)), 3 ether);

        treasury.rescueExcessNative(payable(address(okRec)), 2 ether);
        assertEq(okRec.received(), 2 ether);
        assertEq(address(treasury).balance, 0);
    }

    // 32
    function test_CrossAgentIntentCommitmentIsolated() public {
        address agentB = address(0x7777);
        address[] memory tokens = new address[](1);
        tokens[0] = address(usdt);
        bytes32[] memory actions = new bytes32[](1);
        actions[0] = ACT_PRIVATE_SEND;
        treasury.configureAgentPolicy(agent, true, 500 ether, 1_000 ether, tokens, actions);
        treasury.configureAgentPolicy(agentB, true, 500 ether, 1_000 ether, tokens, actions);

        bytes32 sharedIntent = keccak256("shared-intent-id");
        vm.prank(agentB);
        treasury.authorizeAgentSpend(agentB, address(usdt), 1 ether, ACT_PRIVATE_SEND, sharedIntent);

        // Agent A is NOT griefed/blocked by Agent B consuming the same raw intent id.
        vm.prank(agent);
        uint256 spent = treasury.authorizeAgentSpend(agent, address(usdt), 100 ether, ACT_PRIVATE_SEND, sharedIntent);
        assertEq(spent, 100 ether);
    }

    // 33
    function test_AgentDailyCapLoweredAndOverflowSafe() public {
        address[] memory tokens = new address[](1);
        tokens[0] = address(usdt);
        bytes32[] memory actions = new bytes32[](1);
        actions[0] = ACT_PRIVATE_SEND;
        treasury.configureAgentPolicy(agent, true, 500 ether, 1_000 ether, tokens, actions);
        vm.prank(agent);
        treasury.authorizeAgentSpend(agent, address(usdt), 400 ether, ACT_PRIVATE_SEND, keccak256("i-cap1"));

        // Lower daily cap below already spent amount -> clean denial, no panic
        treasury.configureAgentPolicy(agent, true, 200 ether, 300 ether, tokens, actions);
        (bool okLow, string memory rLow) = treasury.checkAgentSpend(agent, address(usdt), 1 ether, ACT_PRIVATE_SEND);
        assertFalse(okLow);
        assertEq(rLow, "DAILY_CAP_EXCEEDED");

        // Max uint256 cap with non-zero spent -> no arithmetic overflow panic
        treasury.configureAgentPolicy(agent, true, type(uint256).max, type(uint256).max, tokens, actions);
        (bool okMax, string memory rMax) = treasury.checkAgentSpend(agent, address(usdt), type(uint256).max, ACT_PRIVATE_SEND);
        assertFalse(okMax);
        assertEq(rMax, "DAILY_CAP_EXCEEDED");
    }

    // 34
    function test_InvoiceHugeAmountBpsNoOverflow() public {
        uint256 huge = type(uint256).max;
        uint256 expectedMax = (huge / 10_000) * DEFAULT_MAX_BPS + ((huge % 10_000) * DEFAULT_MAX_BPS) / 10_000;
        vm.prank(merchant);
        treasury.createInvoice(keccak256("inv-huge"), address(usdt), huge, expectedMax, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));

        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.RelayerFeeExceeded.selector);
        treasury.createInvoice(keccak256("inv-huge-bad"), address(usdt), huge, expectedMax + 1, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));
    }

    // 35
    function test_PayrollBatchRejectsZeroFieldsAndCrossInvoiceNullifier() public {
        bytes32 sharedNul = keccak256("cross-flow-nul");
        vm.prank(merchant);
        treasury.createInvoice(keccak256("inv-cf"), address(usdt), 50 ether, 0, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));
        vm.prank(payer);
        treasury.settleInvoice(keccak256("inv-cf"), sharedNul, keccak256("sc"), 0, address(0));

        uint256[] memory amts = new uint256[](1);
        amts[0] = 50 ether;
        bytes32[] memory cs = new bytes32[](1);
        cs[0] = keccak256("c");
        bytes32[] memory ns = new bytes32[](1);
        ns[0] = sharedNul;

        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.NullifierAlreadyUsed.selector);
        treasury.executePayrollBatch(keccak256("b-cf"), address(usdt), amts, cs, ns, 0, 0, address(0));

        ns[0] = keccak256("fresh-nul");
        amts[0] = 0;
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.ZeroValue.selector);
        treasury.executePayrollBatch(keccak256("b-z"), address(usdt), amts, cs, ns, 0, 0, address(0));

        amts[0] = 1 ether;
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.ZeroValue.selector);
        treasury.executePayrollBatch(bytes32(0), address(usdt), amts, cs, ns, 0, 0, address(0));
    }

    // 36
    function test_DisclosureRevokeByOwnerAndMissing() public {
        bytes32 missing = keccak256("missing-disc");
        (bool ok, address aud, bool rev) = treasury.verifyDisclosure(missing, sha256("x"));
        assertFalse(ok);
        assertEq(aud, address(0));
        assertFalse(rev);

        vm.expectRevert(ShadeDeskTreasury.DisclosureNotFound.selector);
        treasury.revokeDisclosure(missing);

        bytes32 dId = keccak256("disc-owner-rev");
        vm.prank(merchant);
        treasury.anchorDisclosure(dId, sha256("doc"), keccak256("ref"), auditor);

        // Contract owner can revoke during incident
        treasury.revokeDisclosure(dId);
        vm.expectRevert(ShadeDeskTreasury.DisclosureAlreadyRevoked.selector);
        treasury.revokeDisclosure(dId);
    }

    // 37
    function test_TwoStepOwnershipRejectsUnauthorizedAndZero() public {
        vm.expectRevert(ShadeDeskTreasury.ZeroAddress.selector);
        treasury.transferOwnership(address(0));

        treasury.transferOwnership(merchant);
        vm.prank(payer);
        vm.expectRevert(ShadeDeskTreasury.Unauthorized.selector);
        treasury.acceptOwnership();

        treasury.cancelOwnershipTransfer();
        assertEq(treasury.pendingOwner(), address(0));

        vm.prank(merchant);
        vm.expectRevert(ShadeDeskTreasury.Unauthorized.selector);
        treasury.acceptOwnership();
    }

    // 38 (256-run fuzz)
    function testFuzz_MaxBpsFeeNeverOverflows(uint256 netAmount, uint16 rawBps, bool overByOne) public {
        vm.assume(netAmount > 0);
        uint256 bps = uint256(rawBps) % 1_001;
        treasury.setMaxGlobalRelayerBps(bps);
        uint256 expected = (netAmount / 10_000) * bps + ((netAmount % 10_000) * bps) / 10_000;
        bytes32 invId = keccak256(abi.encode("fbps", netAmount, bps, overByOne));

        if (overByOne && expected < type(uint256).max) {
            vm.prank(merchant);
            vm.expectRevert(ShadeDeskTreasury.RelayerFeeExceeded.selector);
            treasury.createInvoice(invId, address(usdt), netAmount, expected + 1, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));
        } else {
            vm.prank(merchant);
            treasury.createInvoice(invId, address(usdt), netAmount, expected, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));
            (,,, uint256 storedMaxFee,,,,,,) = treasury.invoices(invId);
            assertEq(storedMaxFee, expected);
        }
    }

    // 39 (256-run fuzz)
    function testFuzz_CrossAgentIntentIsolation(bytes32 intent, uint96 aAmt, uint96 bAmt) public {
        vm.assume(intent != bytes32(0) && aAmt > 0 && bAmt > 0);
        address agentB = address(0x8888);
        address[] memory tokens = new address[](1);
        tokens[0] = address(usdt);
        bytes32[] memory actions = new bytes32[](1);
        actions[0] = ACT_PRIVATE_SEND;
        treasury.configureAgentPolicy(agent, true, type(uint96).max, type(uint96).max, tokens, actions);
        treasury.configureAgentPolicy(agentB, true, type(uint96).max, type(uint96).max, tokens, actions);

        vm.prank(agent);
        treasury.authorizeAgentSpend(agent, address(usdt), aAmt, ACT_PRIVATE_SEND, intent);
        vm.prank(agentB);
        treasury.authorizeAgentSpend(agentB, address(usdt), bAmt, ACT_PRIVATE_SEND, intent);

        vm.prank(agent);
        vm.expectRevert(ShadeDeskTreasury.IntentAlreadyUsed.selector);
        treasury.authorizeAgentSpend(agent, address(usdt), 1, ACT_PRIVATE_SEND, intent);
    }

    // 40 (256-run fuzz)
    function testFuzz_RescueNeverDrainsEscrow(uint128 invoiceAmt, uint128 excessAmt, uint128 rescueAmt) public {
        vm.assume(invoiceAmt > 0 && rescueAmt > 0);
        usdt.mint(payer, invoiceAmt);
        usdt.mint(address(treasury), excessAmt);

        bytes32 invId = keccak256(abi.encode("fres", invoiceAmt, excessAmt, rescueAmt));
        vm.prank(merchant);
        treasury.createInvoice(invId, address(usdt), invoiceAmt, 0, keccak256("n"), keccak256("s"), uint64(block.timestamp + 600));
        vm.prank(payer);
        treasury.settleInvoice(invId, keccak256(abi.encode("fresn", invId)), keccak256("sc"), 0, address(0));

        if (rescueAmt <= excessAmt) {
            treasury.rescueExcessTokens(address(usdt), recipient, rescueAmt);
            assertEq(usdt.balanceOf(recipient), rescueAmt);
        } else {
            vm.expectRevert(ShadeDeskTreasury.InsufficientSurplus.selector);
            treasury.rescueExcessTokens(address(usdt), recipient, rescueAmt);
        }
        assertTrue(usdt.balanceOf(address(treasury)) >= treasury.escrowedTokenBalance(address(usdt)), "escrow violated");
    }
}
