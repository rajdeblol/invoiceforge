import { concatHex, isAddress, isHex, keccak256, toHex, toRlp, trim, zeroAddress, type Address, type Hex, type LocalAccount } from 'viem';

export const CHAIN = 688689;
export interface SponsoredCall {
  nonce: bigint; gas: bigint; maxFee: bigint; tip: bigint;
  target: Address; sponsor: Address; data: Hex;
}
function scalar(value: bigint): Hex {
  if (value < 0n || value >= 1n << 64n) throw Error('Quantity outside uint64');
  return value === 0n ? '0x' : toHex(value);
}
function fields(tx: SponsoredCall) {
  if (![tx.target, tx.sponsor].every(a => isAddress(a) && a.toLowerCase() !== zeroAddress)) throw Error('Invalid address');
  if (!isHex(tx.data) || tx.data.length % 2 || tx.tip > tx.maxFee || tx.gas === 0n || tx.maxFee === 0n) throw Error('Invalid call');
  return [scalar(BigInt(CHAIN)), scalar(tx.nonce), scalar(tx.tip), scalar(tx.maxFee), scalar(tx.gas),
    tx.target, '0x' as Hex, tx.data, [], tx.sponsor, '0x' as Hex];
}
export async function signSponsored(tx: SponsoredCall, signer: Pick<LocalAccount, 'sign'>): Promise<Hex> {
  if (!signer.sign) throw Error('Signer must support raw digest signing');
  const payload = fields(tx);
  const digest = keccak256(concatHex(['0x53', toRlp(payload)]));
  const {parseSignature} = await import('viem');
  const sig = parseSignature(await signer.sign({hash: digest}));
  if (sig.yParity === undefined) throw Error('Missing signature parity');
  return concatHex(['0x53', toRlp([...payload, scalar(BigInt(sig.yParity)), trim(sig.r), trim(sig.s)])]);
}
