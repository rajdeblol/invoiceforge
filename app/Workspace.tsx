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
  ["invoices", "Dashboard", "dashboard"],
  ["create", "Create Invoice", "create"],
  ["guide", "How It Works", "book"],
  ["evidence", "Evidence & Proofs", "proof"],
  ["quota", "Quota & Sponsorship", "quota"],
] as const;
export type Section = (typeof tabs)[number][0];
export function Artwork() {
  return (
    <svg className="art" viewBox="0 0 560 390" fill="none" aria-hidden>
      <defs>
        <linearGradient id="glass" x2=".9" y2="1">
          <stop stopColor="#d3fff5" stopOpacity=".86" />
          <stop offset=".32" stopColor="#65e7cc" stopOpacity=".48" />
          <stop offset="1" stopColor="#073434" stopOpacity=".9" />
        </linearGradient>
        <linearGradient id="edge" x2=".8" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".55" stopColor="#6affdf" />
          <stop offset="1" stopColor="#218e80" />
        </linearGradient>
        <linearGradient id="seal" x2="1" y2=".85">
          <stop stopColor="#f1fff4" />
          <stop offset=".48" stopColor="#87ffcf" />
          <stop offset="1" stopColor="#19baa0" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="#0deab1" stopOpacity=".32" />
          <stop offset="1" stopColor="#16a896" stopOpacity="0" />
        </radialGradient>
        <pattern id="grid" width="60" height="32" patternUnits="userSpaceOnUse">
          <path
            d="M0 16 30 0 60 16 30 32Z"
            stroke="#68d5b9"
            strokeOpacity=".13"
            strokeWidth=".8"
          />
          <circle cx="30" r="1.4" fill="#8af5ce" opacity=".55" />
        </pattern>
        <rect id="sheet" width="198" height="238" rx="17" />
      </defs>
      <ellipse cx="280" cy="200" rx="275" ry="195" fill="url(#halo)" />
      <rect width="560" height="390" fill="url(#grid)" className="mesh" />
      <g stroke="#6effce" strokeDasharray="3 5" opacity=".65">
        <path d="M54 236 125 274 460 96 M115 100 495 302" />
      </g>
      {[
        [54, 236],
        [460, 96],
        [115, 100],
        [495, 302],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="7" stroke="#57dfb7" opacity=".45" />
          <circle cx={x} cy={y} r="3" fill="#b9ffdf" />
        </g>
      ))}
      <g className="hover-sheet">
        {[84, 44, 0].map((offset, i) => (
          <g
            key={offset}
            transform={"matrix(.96 .48 -.72 .54 276 " + (42 + offset) + ")"}
          >
            <use
              href="#sheet"
              y="7"
              fill="#063a34"
              stroke="#50c9a6"
              strokeWidth="1.5"
            />
            <use
              href="#sheet"
              fill={i === 2 ? "url(#glass)" : "#0d514a"}
              fillOpacity={i === 2 ? 1 : 0.76}
              stroke="url(#edge)"
              strokeWidth="2"
            />
            <rect
              x="6"
              y="6"
              width="186"
              height="226"
              rx="13"
              stroke="#afffef"
              opacity=".4"
            />
            {i === 2 && (
              <g fill="#dcfff8">
                <path d="M24 26h38v9H24zm0 15h28v9H24zm0 15h10v9H24z" />
                <path
                  d="M112 35h59m-39 13h39M28 94h68m-68 21h103m-103 21h84"
                  stroke="#dafff6"
                  strokeWidth="6"
                  strokeLinecap="round"
                  opacity=".86"
                />
                <path
                  d="M25 76h147M25 162h147"
                  stroke="#c4ffed"
                  strokeDasharray="4 4"
                />
                {Array.from({ length: 22 }, (_, j) => (
                  <rect
                    key={j}
                    x={26 + j * 3.7}
                    y="185"
                    width={j % 3 ? 1 : 2.5}
                    height="22"
                    opacity=".65"
                  />
                ))}
              </g>
            )}
          </g>
        ))}
      </g>
      <g className="seal" transform="translate(394 228) rotate(-12)">
        <circle
          cx="-7"
          cy="5"
          r="56"
          fill="#0a735e"
          stroke="#67ffcb"
          strokeWidth="2"
        />
        <circle r="56" fill="url(#seal)" stroke="#ddfff5" strokeWidth="2" />
        <circle r="48" stroke="#14785c" opacity=".45" />
        <circle r="46" stroke="white" opacity=".68" />
        <path
          d="M-23-1 -7 16 24-16"
          stroke="#09493c"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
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
      <Journey guide go={go} />
      <div className="features">
        {[
          [
            "Activate once",
            "Send one ordinary transaction on Atlantic to activate your wallet. After that, eligible invoice actions can use native Pharos sponsorship. You still sign each action. Token approval uses your own gas.",
          ],
          [
            "Check before signing",
            "Preflight simulates both the sponsor decision and the invoice action. A failed check stops the send before it can waste gas. Network conditions can still change.",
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
