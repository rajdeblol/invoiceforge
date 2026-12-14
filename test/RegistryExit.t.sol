// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "../contracts/InvoiceForgeSponsor.sol";
interface ExitVm {
 function skip(bool) external;
 function deal(address,uint256) external;
 function roll(uint256) external;
 function prank(address) external;
 function expectRevert() external;
}
interface RegistryRead {
 function lockFor(address) external payable;
 function lockedBalanceOf(address) external view returns(uint256);
 function withdrawalOf(address) external view returns(uint256,uint256);
 function getWithdrawDelayBlocks() external view returns(uint256);
}
contract RegistryExitTest {
 ExitVm constant vm=ExitVm(address(uint160(uint256(keccak256("hevm cheat code")))));
 RegistryRead constant reg=RegistryRead(0x6971878D08a820dCd2ac83a879752788aDE4F6C5);
 receive() external payable {}
 function testFullExitOnAtlanticFork() public {
  // Run with --fork-url. No live funds are moved.
  if(address(reg).code.length==0){vm.skip(true);return;}
  InvoiceForgeSponsor s=new InvoiceForgeSponsor(address(this),1 ether,0.01 ether,86400,address(this),500000,2 gwei,0);
  s.setVaultPriceCap(2 gwei);
  vm.deal(address(this),2 ether);
  reg.lockFor{value:1 ether}(address(s));
  vm.expectRevert();s.requestWithdrawal(0.5 ether);
  vm.prank(address(99));vm.expectRevert();s.requestWithdrawal(1 ether);
  s.requestWithdrawal(1 ether);
  (uint256 amount,uint256 ready)=reg.withdrawalOf(address(s));
  require(amount==1 ether && ready>=block.number);
  vm.expectRevert();s.collectWithdrawal();
  vm.roll(ready+1);
  uint256 before=address(this).balance;
  s.collectWithdrawal();
  require(address(this).balance==before+1 ether);
  (amount,)=reg.withdrawalOf(address(s));require(amount==0);
  require(reg.lockedBalanceOf(address(s))==0);
 }
}
