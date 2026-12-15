import { useState } from "react";
const paths = {
  dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  create: "M14 2H5v20h14V7l-5-5v5h5 M8 14h8m-4-4v8",
  book: "M12 6Q8 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14",
  proof: "M12 2L3 6v6q1 7 9 10 8-3 9-10V6z M8 12l3 3 5-6",
  quota: "M2 18a10 10 0 1 1 20 0H2z M12 15l5-6 M6 12l1 1 M12 7v1",
  wallet:
    "M20 8V6H5a2 2 0 0 1 0-4h12v4 M3 4v14q0 2 2 2h15v-5 M22 10h-6a2.5 2.5 0 0 0 0 5h6z",
  fund: "M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3",
  deliver: "M3 14v6h18v-6 M12 16V3m-6 6 6-6 6 6",
  approve: "M21 12a9 9 0 1 1-9-9q2 0 4 1 M8 11l4 4L22 4",
  release: "M2 5h20v14H2z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M5 12h.5m13 0h.5",
  arrow: "M3 12h18m-7-7 7 7-7 7",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export const tabs = [
  ["judge", "Judge Review", "proof"],
  ["invoices", "Dashboard", "dashboard"],
  ["create", "Create Invoice", "create"],
  ["guide", "How It Works", "book"],
  ["evidence", "Evidence & Proofs", "proof"],
  ["quota", "Quota & Sponsorship", "quota"],
] as const;
export type Section = (typeof tabs)[number][0];
const steps = [
  [
    "create",
    "Create",
    "Freelancer",
    "Set the client wallet, due date and amount for each milestone.",
  ],
  [
    "fund",
    "Fund",
    "Client",
    "Approve tUSD spending, then deposit the full amount into escrow.",
  ],
  [
    "deliver",
    "Deliver",
    "Freelancer",
    "Share the work with your client and mark that milestone delivered.",
  ],
  [
    "approve",
    "Approve",
    "Client",
    "Review the work, then approve the milestone for payment.",
  ],
  [
    "release",
    "Release",
    "Either party",
    "Release the approved amount to the freelancer. Repeat for each milestone.",
  ],
] as const;
export function Journey({
  guide = false,
  go,
}: {
  guide?: boolean;
  go: (s: Section) => void;
}) {
  const [current, pick] = useState(0);
  return (
    <section className="journey">
      <div className="sectionhead">
        <h2>{guide ? "From invoice to payout" : "Payment workflow"}</h2>
        <button
          className="text-link"
          onClick={() => go(guide ? "create" : "guide")}
        >
          {guide ? "Create Invoice" : "How it works"} <Icon name="arrow" />
        </button>
      </div>
      <div className="track">
        {steps.map(([icon, title, role], i) => (
          <button
            key={icon}
            onClick={() => pick(i)}
            aria-pressed={current === i}
          >
            <i>
              <Icon name={icon} />
            </i>
            <span>
              {title}
              <small>{role}</small>
            </span>
            {i < 4 && <Icon name="arrow" />}
          </button>
        ))}
      </div>
      <div className="explain" aria-live="polite">
        <b>Step {current + 1} of 5</b>
        <span key={current}>{steps[current][3]}</span>
      </div>
    </section>
  );
}
export function Guide({ go }: { go: (s: Section) => void }) {
  return (
    <>
      <div className="alertbar">
        Full lifecycle completed self-paid. Phase 0 boundaries and Account B
        control completed. V2 sponsored invoice lifecycle also completed.
      </div>
      <Journey guide go={go} />
      <div className="features">
        {[
          [
            "Activate once",
            "Send one ordinary transaction on Atlantic to activate your wallet. After that, eligible create, fund, deliver, approve and release actions can use Pharos native 0x53 sponsored transactions. You still sign each action. Token approval uses your own gas.",
          ],
          [
            "Check before signing",
            "Preflight simulates both the sponsor decision and the invoice action. A failed check blocks broadcast to protect sponsor quota from predictable reverts. Network conditions can still change.",
          ],
          [
            "Protect the pool",
            "Each wallet has its own credit and call limit. Pharos also requires the pool to stay above a minimum balance, called the water level. A personal allowance alone cannot guarantee coverage.",
          ],
          [
            "See who paid",
            "Compare the actual fee with the sender’s balance change. A sponsor can pay even when the work fails, and a declined request can leave the sender paying gas.",
          ],
        ].map(([title, body], i) => (
          <article key={title}>
            <small>0{i + 1}</small>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </div>
      <div className="actions">
        <button onClick={() => go("evidence")}>
          View receipts and boundary checks <Icon name="arrow" />
        </button>
        <button className="quiet" onClick={() => go("quota")}>
          Check sponsorship
        </button>
      </div>
    </>
  );
}
