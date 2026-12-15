import { parseAbi, keccak256, type Address, type Hex, type LocalAccount } from "viem";
import { invoiceGasLimit } from "./gasLimits";
import { preflight } from "./preflight";
import { atlantic } from "./state";
import { signSponsored } from "./native";
export async function guardedSend(
  url: string,
  sender: Address,
  sponsor: Address,
  target: Address,
  data: Hex,
  signer: Pick<LocalAccount, "sign">,
  onProgress?: (stage: "checking" | "signing" | "pending", hash?: Hex) => void,
) {
  const client = await atlantic(url);
  const nonce = BigInt(
    await client.getTransactionCount({ address: sender, blockTag: "pending" }),
  );
  const cap=await client.readContract({address:"0x6971878d08a820dcd2ac83a879752788ade4f6c5",abi:parseAbi(["function maxGasPriceOf(address) view returns(uint256)"]),functionName:"maxGasPriceOf",args:[sponsor]});
  const [suggested,block]=await Promise.all([client.getGasPrice(),client.getBlock()]);
  const maxFee=suggested<cap?suggested:cap;
  if(maxFee===0n || (block.baseFeePerGas??0n)>maxFee)throw Error("Sponsor gas price cap is below the current base fee.");
  const tx = { nonce, sponsor, target, data, gas: invoiceGasLimit(data), maxFee, tip: 0n };
  onProgress?.("checking");
  const preview = await preflight(url, sender, tx);
  if (!preview.ready) throw Error(preview.issues.join(" "));
  onProgress?.("signing");
  const signed = await signSponsored(tx, signer);
  const hash = keccak256(signed);
  try {
    const returned = await client.sendRawTransaction({
      serializedTransaction: signed,
    });
    if (returned !== hash) throw Error("Hash mismatch");
  } catch (error) {
    throw Error(
      "Submission unresolved. Check " +
        hash +
        " before retry. " +
        (error instanceof Error ? error.message : ""),
    );
  }
  onProgress?.("pending", hash);
  const receipt = await client.waitForTransactionReceipt({
    hash,
    timeout: 90000,
  }).catch(() => {
    throw Error("Confirmation unresolved. Check " + hash + " before retry.");
  });
  if (receipt.status !== "success")
    throw Error("Included application revert: " + hash);
  return receipt;
}
