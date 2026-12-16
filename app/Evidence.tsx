import { formatEther } from "viem";
import isolation from "../docs/evidence/challenge-01-isolation.json";
import ledger from "../docs/evidence/challenge-02-ledger-forensics.json";
import exact from "../docs/evidence/exact-budget.json";
import lifecycle from "../docs/evidence/invoice-selfpaid-lifecycle.json";
import sponsored from "../docs/evidence/invoice-sponsored-v2.json";
import ProofReader from "./ProofReader";
import deployment from "../deployments.json";
const scan = "https://atlantic.pharosscan.xyz";
const checks = [
  ["B · Sponsored control", "Success", isolation.bControlAttempt],
  ["C · Identity spoof", "Declined", isolation.cSpoofAttempt],
  ["A · Altered call", "Declined", isolation.aTamperAttempt],
  ["A · App reverted", "Gas charged", ledger.aRevertStep],
  ["A · Direct call", "Self-paid", ledger.aDirectWillPayStep],
] as const;
const labels: Record<string, string> = {
  mint: "Mint test tokens",
  "token approval": "Approve tUSD",
  create: "Create invoice",
  fund: "Fund 100 tUSD",
  deliver: "Deliver work",
  approve: "Approve milestone",
  release: "Release 40 tUSD",
  "cancel remainder": "Refund 60 tUSD",
};
const amount = (value: string) => formatEther(BigInt(value));
function row(
  title: string,
  result: string,
  before: string,
  after: string,
  fee: string,
  payer: string,
  hash: string,
) {
  return (
    <div className="ledgerRow" key={hash}>
      <strong>{title}</strong>
      <span
        className={
          "badge " +
          (result === "Success"
            ? "positive"
            : result === "Gas charged"
              ? "waiting"
              : "neutral")
        }
      >
        {result}
      </span>
      <span title={before + " → " + after + " wei"}>
        {amount(before)} → {amount(after)}
      </span>
      <span>
        {payer} · {amount(fee)}
      </span>
      <a
        href={scan + "/tx/" + hash}
        target="_blank"
        rel="noreferrer"
        aria-label={title + " receipt"}
      >
        Receipt ↗
      </a>
    </div>
  );
}
const heading = (
  <div className="ledgerRow caption">
    <span>Action</span>
    <span>Result</span>
    <span>Budget before → after</span>
    <span>Gas payer · fee</span>
    <span>PharosScan</span>
  </div>
);
export default function Evidence() {
  return (
    <div className="judge-panel">
      <div className="alertbar">
        V2 sponsored lifecycle complete. Organizer audit and funding confirmed.
      </div>
      <section><h2>V2 · Sponsored invoice lifecycle</h2><p>All six actions confirmed with type 0x53. Sender balances stayed unchanged and registry balance decreased by the actual gas fee.</p>{heading}{sponsored.filter(r=>r.paymentMode==="SPONSORED").map(r=>row(labels[r.label],"Success",r.budgetBefore!,r.budgetAfter!,r.actualFeeWei!,"Sponsor",r.hash))}<a href="https://github.com/rajdeblol/invoiceforge/blob/main/docs/SPONSORED_FINAL.md">Final sponsored proof pack ↗</a></section>
      <section>
        <h2>Phase 0 · Native 0x53 sponsorship</h2>
        <p>
          ChallengeSponsor paid for B on the reference app. The two declined
          requests left wallet quotas intact. Figures are in PROS.
        </p>
        {heading}
        {checks.map(([title, result, r]) =>
          row(
            title,
            result,
            r.snapshotBefore.challengeQuota.remainingWei,
            r.snapshotAfter.challengeQuota.remainingWei,
            r.forensics.actualGasFeeWei,
            r.forensics.senderDeltaWei === "0" ? "Sponsor" : "Sender",
            r.forensics.txHash,
          ),
        )}
        <details>
          <summary>Fee attribution and remainingBudgetWei snapshots</summary>
          {checks.map(([title, , r]) => (
            <p key={title}>
              {title} · {r.snapshotBefore.challengeQuota.remainingWei} →{" "}
              {r.snapshotAfter.challengeQuota.remainingWei} wei · Sender change{" "}
              {r.forensics.senderDeltaWei} wei · Fee{" "}
              {r.forensics.actualGasFeeWei} wei
            </p>
          ))}
        </details>
      </section>
      <div className="features">
        <article>
          <span className="badge neutral">
            Policy simulation · Block {exact.block}
          </span>
          <h3>Exact quota accepted · +1 wei declined</h3>
          <p>
            A had {exact.budgetWei} wei left. The policy returned{" "}
            {exact.exact[0]} at the limit and {exact.plusOne[0]} one wei above
            it. These read-only checks used a gas limit of 1. Neither proves an
            executable transaction.
          </p>
        </article>
        <article>
          <span className="badge waiting">On-chain revert · Reference app</span>
          <h3>Why preflight matters</h3>
          <p>
            A’s failed call spent{" "}
            {amount(ledger.aRevertStep.forensics.actualGasFeeWei)} PROS in
            sponsor gas. B’s allowance stayed independent. InvoiceForge
            simulates the call before signing to catch predictable failures.
            This receipt shows the risk, not a preflight rejection.
          </p>
        </article>
      </div>
      <section>
        <h2>InvoiceForge · Payment receipts</h2>
        <p>
          Both participants paid their own gas. The invoice sponsor’s wallet
          credits stayed unchanged. Amounts below are in PROS.
        </p>
        <div className="actions setup">
          Setup receipts
          {lifecycle
            .filter((r) => !r.budgetBefore)
            .map((r) => (
              <a
                key={r.hash}
                target="_blank"
                rel="noreferrer"
                href={scan + "/tx/" + r.hash}
              >
                {labels[r.label]} ↗
              </a>
            ))}
        </div>
        {heading}
        {lifecycle.map((r) =>
          r.budgetBefore && r.budgetAfter && r.actualFeeWei
            ? row(
                labels[r.label],
                "Success",
                r.budgetBefore,
                r.budgetAfter,
                r.actualFeeWei,
                "Sender",
                r.hash,
              )
            : null,
        )}
        <details>
          <summary>Invoice credit snapshots in wei</summary>
          {lifecycle
            .filter((r) => r.budgetBefore)
            .map((r) => (
              <p key={r.hash}>
                {labels[r.label]} · {r.budgetBefore} → {r.budgetAfter}
              </p>
            ))}
        </details>
      </section>
      <section>
        <h2>Boundary receipts and submission record</h2>
        <p>
          The identity-spoof and altered-call checks both declined sponsorship.
          Their receipts show sender-paid gas and unchanged quotas.
        </p>
        {[
          ["Identity spoof", isolation.cSpoofAttempt],
          ["Altered call", isolation.aTamperAttempt],
          ["Account B control", isolation.bControlAttempt],
        ].map(([title, item]) => {
          const record = item as typeof isolation.cSpoofAttempt;
          return (
            <article className="proof-reference" key={String(title)}>
              <h3>{String(title)}</h3>
              <p>Block {record.forensics.blockNumber}</p>
              <a
                className="mono"
                href={scan + "/tx/" + record.forensics.txHash}
              >
                {record.forensics.txHash} ↗
              </a>
            </article>
          );
        })}
        <p>
          <a href="/api/submission-proof" target="_blank" rel="noreferrer">
            Read SUBMISSION_PROOF.md ↗
          </a>{" "}
          for the evidence scope, verification commands and remaining work.
        </p>
      </section>
      <ProofReader />
      <details>
        <summary>Contracts and wallet support</summary>
        {[
          ["Escrow", deployment.InvoiceEscrow],
          ["Sponsor", deployment.InvoiceForgeSponsor],
        ].map(([name, address]) => (
          <p key={name}>
            <a href={scan + "/address/" + address}>
              {name} · {address} ↗
            </a>
          </p>
        ))}
        <p>
          Native signing requires unprefixed eth_sign support. Use the local
          signing SDK for wallets that prefix signatures. Setup and verification
          commands are in the submission repository.
        </p>
      </details>
    </div>
  );
}
