// No key needed for the default preview. --send explicitly creates one unfunded invoice.
import { privateKeyToAccount } from "viem/accounts";
import {
  encodeFunctionData,
  parseAbi,
  keccak256,
  stringToHex,
  getAddress,
  type Hex,
} from "viem";
import { client, sponsor, target, wallets, json } from "./common";
import { preflight } from "../../sdk/preflight";
import { guardedSend } from "../../sdk/guardedSend";
const key = process.env.INVOICEFORGE_SIGNER_KEY as Hex | undefined;
const account = key ? privateKeyToAccount(key) : undefined;
const sender = account?.address || wallets[0];
const customer = getAddress(process.env.INVOICE_CLIENT || wallets[1]);
const block = await client.getBlock();
const data = encodeFunctionData({
  abi: parseAbi(["function createInvoice(address,uint256[],uint256,bytes32)"]),
  functionName: "createInvoice",
  args: [
    customer,
    [1000000n],
    block.timestamp + 86400n,
    keccak256(stringToHex("Integration example: unfunded test invoice")),
  ],
});
const url =
  process.env.PHAROS_RPC_URL || "https://atlantic.dplabs-internal.com";
if (!process.argv.includes("--send")) {
  console.log(
    json(
      await preflight(url, sender, {
        nonce: BigInt(
          await client.getTransactionCount({
            address: sender,
            blockTag: "pending",
          }),
        ),
        sponsor,
        target,
        data,
        gas: 400000n,
        maxFee: 2000000000n,
        tip: 0n,
      }),
    ),
  );
} else {
  if (!account)
    throw Error(
      "Set INVOICEFORGE_SIGNER_KEY to an activated, operator-allowlisted wallet.",
    );
  const receipt = await guardedSend(
    url,
    account.address,
    sponsor,
    target,
    data,
    account,
  );
  console.log(
    json({
      hash: receipt.transactionHash,
      status: receipt.status,
      block: receipt.blockNumber,
      receiptFeeWei: receipt.gasUsed * receipt.effectiveGasPrice,
      note: "Run the ledger to reconcile registry payment; a successful receipt alone does not establish fee attribution.",
    }),
  );
}
