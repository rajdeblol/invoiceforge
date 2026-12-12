import {expect,test} from 'vitest';
import {reconcile} from './reconcile';
const sample={fee:42n,value:0n,senderDelta:0n,vaultDelta:-42n,singleTransaction:true,hasApproval:true};
test('independent balances support a zero-value sponsored fee',()=>expect(reconcile(sample)).toBe('balances_match_sponsor_fee'));
test('whole-block deltas cannot attribute interleaved transactions',()=>expect(reconcile({...sample,singleTransaction:false})).toBe('unverified'));
test('declared payer alone cannot establish sponsor payment',()=>expect(reconcile({...sample,hasApproval:false})).toBe('unverified'));
test('a charged sender and unchanged vault are surfaced',()=>expect(reconcile({...sample,hasApproval:false,senderDelta:-42n,vaultDelta:0n})).toBe('balances_match_sender_fee'));
