export interface FeeObservations {
 fee:bigint; value:bigint; senderDelta:bigint; vaultDelta:bigint;
 singleTransaction:boolean; hasApproval:boolean;
}
export function reconcile(x:FeeObservations) {
 if(!x.singleTransaction || x.value!==0n || x.fee<=0n) return 'unverified';
 if(x.hasApproval && x.senderDelta===0n && x.vaultDelta===-x.fee) return 'balances_match_sponsor_fee';
 if(!x.hasApproval && x.senderDelta===-x.fee && x.vaultDelta===0n) return 'balances_match_sender_fee';
 return 'unverified';
}
