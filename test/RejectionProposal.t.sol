// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "../proposals/InvoiceEscrowWithRejection.sol";
interface RejectVm {function prank(address) external; function expectRevert() external;}
contract RejectToken {
 mapping(address=>uint256) public balanceOf;
 function mint(address user,uint256 amount) external {balanceOf[user]+=amount;}
 function transferFrom(address from,address to,uint256 amount) external returns(bool){balanceOf[from]-=amount;balanceOf[to]+=amount;return true;}
 function transfer(address to,uint256 amount) external returns(bool){balanceOf[msg.sender]-=amount;balanceOf[to]+=amount;return true;}
}
contract RejectionProposalTest {
 RejectVm constant vm=RejectVm(address(uint160(uint256(keccak256("hevm cheat code")))));
 InvoiceEscrowWithRejection escrow;
 RejectToken token;
 address client=address(123);
 uint256 id;
 function setUp() public {
 token=new RejectToken();escrow=new InvoiceEscrowWithRejection(address(token));
 uint256[] memory amounts=new uint256[](2);amounts[0]=40;amounts[1]=60;
 id=escrow.createInvoice(client,amounts,block.timestamp+1 days,bytes32(0));
 token.mint(client,100);vm.prank(client);escrow.fundEscrow(id);escrow.markDelivered(id,0);
 }
 function testClientRejectThenFullRefund() public {
 vm.prank(client);escrow.rejectMilestone(id,0);
 require(!escrow.getMilestones(id)[0].delivered);
 vm.prank(client);escrow.cancelInvoice(id);
 require(token.balanceOf(client)==100 && token.balanceOf(address(escrow))==0);
 }
 function testRejectThenRedeliverApproveAndPay() public {
 vm.prank(client);escrow.rejectMilestone(id,0);escrow.markDelivered(id,0);
 vm.prank(client);escrow.approveMilestone(id,0);escrow.releaseMilestone(id,0);
 vm.prank(client);escrow.cancelInvoice(id);
 require(token.balanceOf(address(this))==40 && token.balanceOf(client)==60);
 }
 function testCreatorCannotReject() public {vm.expectRevert();escrow.rejectMilestone(id,0);}
 function testApprovedCannotBeRejected() public {
 vm.prank(client);escrow.approveMilestone(id,0);
 vm.prank(client);vm.expectRevert();escrow.rejectMilestone(id,0);
 }
 function testRejectUndeliveredOrCancelledFails() public {
 vm.prank(client);vm.expectRevert();escrow.rejectMilestone(id,1);
 vm.prank(client);escrow.rejectMilestone(id,0);
 vm.prank(client);escrow.cancelInvoice(id);
 vm.prank(client);vm.expectRevert();escrow.rejectMilestone(id,0);
 }
}
