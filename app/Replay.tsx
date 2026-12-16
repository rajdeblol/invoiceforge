import { useState, useEffect } from "react";
import history from "../docs/evidence/invoice-sponsored-v2.json";
import { Icon, type Section } from "./Workspace";

const stages = [
  [
    "create",
    "Created",
    "The freelancer split a 100 tUSD invoice into two milestones.",
    0,
  ],
  ["fund", "Funded", "The client deposited all 100 tUSD into escrow.", 100],
  [
    "deliver",
    "Delivered",
    "The freelancer submitted milestone one for review.",
    100,
  ],
  [
    "approve",
    "Approved",
    "The client approved the first milestone for payment.",
    100,
  ],
  [
    "release",
    "Released",
    "The freelancer withdrew 40 tUSD for the approved work.",
    60,
  ],
  [
    "cancel remainder",
    "Refunded",
    "The client cancelled the second milestone and received 60 tUSD back.",
    0,
  ],
] as const;

export function Monogram() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 36 32"
      fill="currentColor"
      width="33"
      height="30"
    >
      <path d="M9 2H35L32 9H6ZM5 12H27L24 19H2ZM1 22H12L9 30H1Z" />
    </svg>
  );
}
function Folder({ step }: { step: number }) {
  return (
    <div className="desk" aria-hidden="true">
      <div className="file">
        <div className="backsheet" />
        <div className="document">
          <div className="paper-head">
            <Monogram />
            INV – 0002
          </div>
          <div className="paper-amount">
            100.00 <span>tUSD</span>
          </div>
          {[40, 60].map((n, i) => (
            <div className="paper-row" key={n}>
              <span>Milestone 0{i + 1}</span>
              <b>{n}.00</b>
            </div>
          ))}
          <div className="paper-row held" key={step}>
            In escrow <b>{stages[step][3]}.00</b>
          </div>
          <div className="stamp" key={"stamp" + step}>
            {stages[step][1]}
          </div>
        </div>
        <div className="pocket">
          <svg
            viewBox="0 0 420 166"
            preserveAspectRatio="none"
            className="engraving"
            fill="none"
          >
            {Array.from({ length: 48 }, (_, i) => (
              <path
                key={i}
                stroke="#802600"
                strokeWidth=".7"
                d={
                  "M 0 " +
                  (78 + i * 2.7) +
                  " Q 90 " +
                  (180 + i * 2) +
                  " 201 " +
                  (90 + i * 2.5) +
                  " T 435 " +
                  (36 + i * 3.8)
                }
              />
            ))}
          </svg>
          <div className="file-label">
            <Monogram />
            InvoiceForge
          </div>
          <div className="barcode" />
        </div>
      </div>
    </div>
  );
}
export function Replay({ go }: { go: (tab: Section) => void }) {
  const [step, setStep] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [label, name, description] = stages[step];
  const record = history.find((r) => r.label === label)!;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (step === stages.length - 1) setPlaying(false);
      else setStep(step + 1);
    }, 3200);
    return () => clearTimeout(timer);
  }, [step, playing]);
  function play() {
    if (!playing && step === stages.length - 1) setStep(0);
    setPlaying(!playing);
  }
  return (
    <>
      <section className="opening">
        <div className="copy">
          <div className="overline">
            <span />
            Pharos Atlantic <i /> Testnet
          </div>
          <h1>
            Gasless milestone escrow
            <br />
            <em>for freelancers.</em>
          </h1>
          <p>
            Clients fund the project upfront. Eligible invoice actions use native Pharos sponsorship, so you can focus on delivering the work.
          </p>
          <div className="actions">
            <button onClick={() => go("create")}>
              Create invoice <Icon name="arrow" />
            </button>
            <button
              className="preview"
              onClick={() => {
                if (playing) {
                  setPlaying(false);
                  return;
                }
                setStep(0);
                setPlaying(true);
                document
                  .getElementById("replay")
                  ?.scrollIntoView({
                    block: "nearest",
                    behavior: window.matchMedia(
                      "(prefers-reduced-motion: reduce)",
                    ).matches
                      ? "instant"
                      : "smooth",
                  });
              }}
            >
              <span>{playing ? "Ⅱ" : "▶"}</span>
              {playing ? "Pause replay" : "Watch replay"}
            </button>
          </div>
        </div>
        <Folder step={step} />
      </section>
      <section className="hero-proof" aria-label="Recorded sponsored invoice results">
        <div><strong>6</strong><span>Sponsored invoice actions</span></div>
        <div><strong>0 <small>PROS</small></strong><span>User gas for these six actions</span></div>
        <div><strong>100 <small>tUSD</small></strong><span>Funded into escrow</span></div>
        <p>Recorded Invoice #2 · Mint and token approval were self-paid setup. <button className="proofLink" onClick={() => go("judge")}>Verify the receipts ↗</button></p>
      </section>
      <section id="replay" aria-label="Payment replay">
        <div className="replay-header">
          <h2>Payment replay</h2>
          <span>Invoice #0002 · 6 sponsored actions</span>
          <button className="proofLink" onClick={() => go("judge")}>
            Judge review <Icon name="arrow" />
          </button>
        </div>
        <div className="sequence">
          <button
            className="play"
            onClick={play}
            aria-label={playing ? "Pause timeline" : "Play timeline"}
          >
            {playing ? "Ⅱ" : "▶"}
          </button>
          {stages.map(([key, title], i) => (
            <button
              key={key}
              aria-pressed={i === step}
              className={i < step ? "past" : ""}
              onClick={() => {
                setPlaying(false);
                setStep(i);
              }}
            >
              <span>{i < step ? "✓" : "0" + (i + 1)}</span>
              {title}
            </button>
          ))}
        </div>
        <div className="captionLine" aria-live="polite">
          <p key={label}>{description}</p>
          <a
            target="_blank"
            rel="noreferrer"
            aria-label={name + " receipt on PharosScan"}
            href={"https://atlantic.pharosscan.xyz/tx/" + record.hash}
          >
            View receipt ↗
          </a>
        </div>
      </section>
    </>
  );
}
