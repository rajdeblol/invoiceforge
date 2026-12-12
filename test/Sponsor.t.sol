// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "../contracts/InvoiceForgeSponsor.sol";

interface Clock {
    function prank(address) external;
    function warp(uint256) external;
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
        sponsor = new InvoiceForgeSponsor(address(this), 1000, 300, 1 days, address(this), 150, 3, 60);
        sponsor.configureUser(A, 2, 600);
        sponsor.configureUser(B, 1, 400);
        sponsor.setAllowed(address(this), 0x12345678, true);
    }

    function pay(address user) internal returns (bool) {
        PaymentContext memory c = context(user);
        vm.prank(user);
        return sponsor.willPay(c);
    }

    function testCooldownAndIndependentControl() public {
        require(pay(A));
        require(!pay(A));
        require(pay(B));
        vm.warp(block.timestamp + 60);
        require(pay(A));
        vm.warp(block.timestamp + 60);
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

    function testInterfaces() public view {
        require(sponsor.supportsInterface(0x1e0cf379));
        require(sponsor.supportsInterface(0x01ffc9a7));
        require(!sponsor.supportsInterface(0xffffffff));
    }
}
