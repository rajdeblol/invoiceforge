import { expect, test } from 'vitest';
import { concatHex, fromRlp, padHex, keccak256, recoverAddress, toRlp, type Hex } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { signSponsored } from './codec0x53';
test('contract-payer envelope recovers the signer over the eleven unsigned fields', async () => {
  const account = privateKeyToAccount(generatePrivateKey());
  const tx = {nonce: 0n, gas: 180000n, maxFee: 3n, tip: 1n, target: account.address, sponsor: account.address, data: '0x12345678' as Hex};
  const signed = await signSponsored(tx, account);
  expect(signed.slice(0,4)).toBe('0x53');
  const f = fromRlp(('0x' + signed.slice(4)) as Hex) as Hex[];
  expect(f).toHaveLength(14);
  expect(BigInt(f[0])).toBe(688689n);
  expect(f[1]).toBe('0x');
  const hash = keccak256(concatHex(['0x53', toRlp(f.slice(0,11))]));
  const address = await recoverAddress({hash, signature: {r:padHex(f[12]), s:padHex(f[13]), yParity:f[11] === '0x' ? 0 : 1}});
  expect(address).toBe(account.address);
});
