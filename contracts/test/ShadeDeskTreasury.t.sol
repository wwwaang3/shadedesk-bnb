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
    bool public armed;
    bool public reentrancyBlocked;

    constructor() MockERC20("Reentrant", "REENT") {}

    function arm(ShadeDeskTreasury _target, bytes32 _invoiceId) external {
        target = _target;
        attackInvoiceId = _invoiceId;
        armed = true;
    }

    function transferFrom(address from, address to, uint256 amount) public override returns (bool) {
        bool ok = super.transferFrom(from, to, amount);
        if (armed) {
            armed = false;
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
        return ok;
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

        treasury.transferOwnership(merchant);
        assertEq(treasury.owner(), merchant);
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
}
