// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "../contracts/InvoiceForgeSponsor.sol";

interface Clock {
    function prank(address) external;
    function warp(uint256) external;
    function record() external;
    function accesses(address) external returns(bytes32[] memory,bytes32[] memory);
}

contract SponsorTest {
    Clock constant vm = Clock(address(uint160(uint256(keccak256("hevm cheat code")))));
    InvoiceForgeSponsor sponsor;
    address constant A = address(11);
    address constant B = address(12);

    function context(address user) internal view returns (PaymentContext memory c) {
        c.chainId = block.chainid;
        c.sender = user;
        c.gasLimit = 100;
        c.maxFeePerGas = 2;
        c.calls = new Call[](1);
        c.calls[0] = Call(address(this), 0, hex"12345678");
    }

    function setUp() public {
        sponsor = new InvoiceForgeSponsor(address(this), 1000, 300, 1 days, address(this), 150, 3, 0);
        sponsor.configureUser(A, 2, 600);
        sponsor.configureUser(B, 1, 400);
        sponsor.setAllowed(address(this), 0x12345678, true);
    }

    function pay(address user) internal returns (bool) {
        PaymentContext memory c = context(user);
        vm.prank(user);
        return sponsor.willPay(c);
    }

    function testPersistentQuotaAndIndependentControl() public {
        require(pay(A));
        require(pay(B));
        vm.warp(block.timestamp + 365 days);
        require(pay(A));
        vm.warp(block.timestamp + 365 days);
        require(!pay(A));
    }

    function testCapsAndSenderMismatch() public {
        PaymentContext memory c = context(A);
        c.gasLimit = 151;
        vm.prank(A);
        require(!sponsor.willPay(c));
        c = context(A);
        c.maxFeePerGas = 4;
        vm.prank(A);
        require(!sponsor.willPay(c));
        c = context(A);
        vm.prank(B);
        require(!sponsor.willPay(c));
        require(pay(A));
    }

    function testOwnerReset() public {
        require(pay(A)); require(pay(A)); require(!pay(A));
        sponsor.configureUser(A, 1, 200);
        require(pay(A)); require(!pay(A));
    }
    function testExactCreditAndPlusOne() public {
        sponsor.configureUser(A, 2, 199);
        require(!pay(A));
        sponsor.configureUser(A, 2, 200);
        require(pay(A)); require(!pay(A));
    }
    function testDifferentSendersWriteDisjointSlots() public {
        vm.record();require(pay(A));(,bytes32[] memory a)=vm.accesses(address(sponsor));
        vm.record();require(pay(B));(,bytes32[] memory b)=vm.accesses(address(sponsor));
        require(a.length>0 && b.length>0);
        for(uint256 i;i<a.length;i++)for(uint256 j;j<b.length;j++)require(a[i]!=b[j],"shared write");
    }
    function testInterfaces() public view {
        require(sponsor.supportsInterface(0x1e0cf379));
        require(sponsor.supportsInterface(0x01ffc9a7));
        require(!sponsor.supportsInterface(0xffffffff));
    }
}
