import { keccak256, type Address, type Hex, type LocalAccount } from "viem";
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
  const maxFee = await client.getGasPrice();
  const tx = { nonce, sponsor, target, data, gas: 450000n, maxFee, tip: 0n };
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
