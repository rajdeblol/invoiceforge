// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "../contracts/InvoiceEscrow.sol";

interface Vm {
    function prank(address) external;
}

contract Token {
    mapping(address => uint256) public balanceOf;

    function mint(address user, uint256 amount) external {
        balanceOf[user] += amount;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(balanceOf[from] >= amount);
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        require(balanceOf[msg.sender] >= amount);
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract InvoiceTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    function testLifecycleAndDeliveryProtection() public {
        Token token = new Token();
        InvoiceEscrow escrow = new InvoiceEscrow(address(token));
        address client = address(123);
        uint256[] memory amounts = new uint256[](2);
        amounts[0] = 40;
        amounts[1] = 60;
        uint256 id = escrow.createInvoice(client, amounts, block.timestamp + 1 days, bytes32(0));
        token.mint(client, 100);
        vm.prank(client);
        escrow.fundEscrow(id);
        escrow.markDelivered(id, 0);
        vm.prank(client);
        (bool ok,) = address(escrow).call(abi.encodeCall(escrow.cancelInvoice, (id)));
        require(!ok, "protect delivery");
        vm.prank(client);
        escrow.approveMilestone(id, 0);
        escrow.releaseMilestone(id, 0);
        require(token.balanceOf(address(this)) == 40);
        vm.prank(client);
        escrow.cancelInvoice(id);
        require(token.balanceOf(client) == 60 && token.balanceOf(address(escrow)) == 0);
    }
}
