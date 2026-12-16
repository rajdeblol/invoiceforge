import assert from "node:assert/strict";
import {
  createPublicClient,
  http,
  parseAbi,
  keccak256,
  type Hash,
  type Hex,
} from "viem";
import { formatEther } from "viem";
import { decision, labCases, type Check } from "../../../sdk/review";
import { publicRpc } from "../../../sdk/atlantic";
import {
  deployment,
  identity,
  sponsor,
  target,
} from "../../../scripts/operator/common";
import { operatorChecks } from "../../../scripts/operator/checks";
import { checkSponsored } from "../../../scripts/check-sponsored.mjs";
import history from "../../../docs/evidence/invoice-sponsored-v2.json";
import control from "../../../docs/evidence/b-control.json";
import outcomes from "../../../docs/supplement/fee-outcomes.json";
import pair from "../../../docs/supplement/same-block.json";

const abi = parseAbi([
  "function willPay((uint256 chainId,address sender,uint64 nonce,uint64 gasLimit,uint256 maxFeePerGas,uint256 maxPriorityFeePerGas,(address to,uint256 value,bytes data)[] calls,bytes payerData)) returns (bool)",
]);
const records = history.filter((r) => r.paymentMode === "SPONSORED");
const blockNumber = BigInt(records[0].receipt.blockNumber) - 1n;
type Meta = Omit<Check, "detail" | "status">;
export async function check(
  meta: Meta,
  run: () => Promise<string>,
): Promise<Check> {
  try {
    return { ...meta, status: "Pass", detail: await run() };
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "ERR_ASSERTION")
      return {
        ...meta,
        status: "Fail",
        detail: "Result differs from the recorded evidence.",
      };
    return {
      ...meta,
      status: "Unavailable",
      detail: "RPC data missing or incomplete. Retry with an archive RPC.",
    };
  }
}

export async function report() {
  const rpc = createPublicClient({
    transport: http(process.env.PHAROS_RPC_URL || publicRpc, {
      batch: { batchSize: 12, wait: 10 },
      retryCount: 1,
      retryDelay: 800,
      timeout: 12000,
      fetchOptions: { cache: "no-store" },
    }),
  });
  const ops = operatorChecks(rpc);
  const network = await check({ name: "Atlantic · v2 sponsor" }, async () => {
    assert.equal(await rpc.getChainId(), 688689);
    assert.deepEqual(
      records.map((r) => r.label),
      ["create", "fund", "deliver", "approve", "release", "cancel remainder"],
    );
    assert.equal(new Set(records.map((r) => r.hash)).size, 6);
    assert.deepEqual(
      outcomes.cases.map((r) => r.name),
      ["above-cap", "policy-decline", "approved-target-revert"],
    );
    const code = await rpc.getCode({ address: sponsor, blockNumber });
    if (!code) throw Error("No code");
    assert.equal(keccak256(code), outcomes.runtimeCodeHash);
    assert.equal((await identity(rpc)).runtimeCodeHash, pair.runtimeCodeHash);
    assert.equal(outcomes.sponsor.toLowerCase(), sponsor.toLowerCase());
    return "Chain 688689 · current and historical sponsor runtime match";
  });
  if (network.status !== "Pass")
    return [
      {
        ...network,
        detail:
          network.status === "Fail"
            ? "Chain or sponsor mismatch. Remaining checks skipped."
            : "RPC unavailable. Remaining checks skipped.",
      },
    ];
  const lifecycle = records.map((row) =>
    check(
      {
        name: "Invoice #2 · " + row.label,
        block: String(row.receipt.blockNumber),
      },
      async () => {
        const result = await checkSponsored(rpc, deployment, row);
        return (
          formatEther(BigInt(result.feeWei)) +
          " PROS · vault paid · sender balance unchanged"
        );
      },
    ),
  );
  const reference = check(
    {
      name: "Account B · reference control",
      block: control.forensics.blockNumber,
    },
    async () => {
      const hash = control.forensics.txHash as Hash;
      const [r, t] = await Promise.all([
        rpc.getTransactionReceipt({ hash }),
        rpc.request({ method: "eth_getTransactionByHash", params: [hash] }),
      ]);
      if (!t) throw Error("Missing control");
      const b = await rpc.getBlock({ blockNumber: r.blockNumber });
      assert.equal(r.blockHash, b.hash);
      assert.equal(b.transactions[r.transactionIndex], hash);
      assert.equal(r.blockNumber, BigInt(control.forensics.blockNumber));
      assert.equal(r.status, "success");
      assert.equal(String(t.type), "0x53");
      assert.equal(
        (t as typeof t & { payer?: string }).payer?.toLowerCase(),
        control.payer.toLowerCase(),
      );
      assert.equal(r.from.toLowerCase(), control.sender.toLowerCase());
      assert.equal(
        r.gasUsed * r.effectiveGasPrice,
        BigInt(control.forensics.actualGasFeeWei),
      );
      return "Successful 0x53 · ChallengeSponsor payer and fee match";
    },
  );
  const fees = outcomes.cases.map((row) =>
    check(
      {
        name:
          row.name === "above-cap"
            ? "Admission above the price cap"
            : row.name === "policy-decline"
              ? "Policy decline"
              : "Approved target revert",
        block:
          row.name === "above-cap"
            ? row.before.blockNumber + "–" + row.after.blockNumber
            : row.after.blockNumber,
      },
      async () => {
        const fee = await ops.outcome(row);
        if (!fee)
          return "Recorded RPC rejection · no inclusion found · snapshots match";
        return (
          (row.name === "policy-decline" ? "Sender" : "Sponsor") +
          " paid " +
          fee +
          " wei · expected revert"
        );
      },
    ),
  );
  const same = check(
    { name: "Two wallets · same block", block: "34764504" },
    async () => {
      assert.equal(await ops.sameBlock(pair), true);
      return "Both sponsored receipts and separate credit deductions match";
    },
  );
  async function lab(): Promise<Check[]> {
    const meta = labCases.map((c) => ({
      simulation: true,
      block: String(blockNumber),
      name:
        c.name +
        " · " +
        c.gas +
        " gas × " +
        c.price +
        " wei" +
        (c.selector ? " · " + c.selector : ""),
    }));
    let controlApproved: boolean | undefined;
    try {
      const tx = await rpc.getTransaction({ hash: records[0].hash as Hash });
      assert.equal(tx.to?.toLowerCase(), target.toLowerCase());
      assert.equal(tx.blockNumber, blockNumber + 1n);
      assert.equal(tx.input.slice(0, 10), "0xae56f8fa");
      const results = await Promise.allSettled(
        labCases.map(async (c) => {
          const data = c.selector
            ? ((c.selector + tx.input.slice(10)) as Hex)
            : tx.input;
          const response = await rpc.simulateContract({
            address: sponsor,
            abi,
            functionName: "willPay",
            account: tx.from,
            blockNumber,
            args: [
              {
                chainId: 688689n,
                sender: tx.from,
                nonce: BigInt(tx.nonce),
                gasLimit: BigInt(c.gas),
                maxFeePerGas: BigInt(c.price),
                maxPriorityFeePerGas: tx.maxPriorityFeePerGas ?? 0n,
                calls: [{ to: target, value: 0n, data }],
                payerData: "0x",
              },
            ],
          });
          return response.result;
        }),
      );
      if (results[0].status === "fulfilled") controlApproved = results[0].value;
      return results.map((r, i) => ({
        ...meta[i],
        ...(r.status === "fulfilled"
          ? decision(labCases[i].expected, r.value, controlApproved)
          : {
              status: "Unavailable" as const,
              detail: "No boolean returned by eth_call.",
            }),
      }));
    } catch (e) {
      return Promise.all(
        meta.map((m) =>
          check(m, async () => {
            throw e;
          }),
        ),
      );
    }
  }
  const [items, simulations] = await Promise.all([
    Promise.all([...lifecycle, reference, ...fees, same]),
    lab(),
  ]);
  return [network, ...items, ...simulations];
}
