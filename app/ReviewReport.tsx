import { useState } from "react";
import { summary, type Check } from "../sdk/review";

export function ReviewReport() {
  const [rows, setRows] = useState<Check[]>([]);
  const [busy, setBusy] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string>();
  function download() {
    const payload = {
      checkedAt,
      network: 688689,
      scope:
        "Receipt verification and historical eth_call simulations; no transactions sent",
      rows,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "invoiceforge-verification.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function verify() {
    setBusy(true);
    setRows([]);
    setCheckedAt(undefined);
    try {
      const response = await fetch("/api/review", {
        cache: "no-store",
        signal: AbortSignal.timeout(60000),
      });
      if (!response.ok) throw Error();
      const result = await response.json();
      if (!Array.isArray(result) || !result.length) throw Error();
      setRows(result);
      setCheckedAt(new Date().toISOString());
    } catch {
      setRows([
        {
          name: "Atlantic report",
          status: "Unavailable",
          detail:
            "Could not load the report. Retry when the server is reachable.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }
  const results = (simulation: boolean) =>
    rows
      .filter((r) => Boolean(r.simulation) === simulation)
      .map((r) => (
        <li key={r.name}>
          <div>
            <strong>{r.name}</strong>
            <small>
              {simulation ? "Simulation · eth_call · " : ""}
              {r.block ? "Block " + r.block + " · " : ""}
              {r.detail}
            </small>
          </div>
          <b data-result={r.status}>{r.status}</b>
        </li>
      ));
  return (
    <section className="review-report" aria-labelledby="report-title">
      <div className="overline">Independent verification · Read-only</div>
      <div className="sectionhead">
        <h2 id="report-title">Verify the sponsored run</h2>
        <button disabled={busy} onClick={verify}>
          {busy
            ? "Checking Atlantic…"
            : rows.length
              ? "Run again"
              : "Verify all checks"}
        </button>
      </div>
      <p className="review-intro">
        Check the v2 sponsor, six invoice receipts, Account B control, fee
        outcomes and two wallets in the same block. No wallet required.
      </p>
      <div
        className="review-track"
        data-busy={busy}
        data-result={
          rows.some((r) => r.status === "Fail")
            ? "Fail"
            : rows.some((r) => r.status === "Unavailable")
              ? "Unavailable"
              : "Pass"
        }
        role="progressbar"
        aria-label="Verification progress"
        aria-valuemin={0}
        aria-valuemax={16}
        aria-valuenow={busy ? undefined : rows.length}
        aria-valuetext={
          busy
            ? "Checking receipts and historical state"
            : rows.length + " checks returned"
        }
      >
        <span
          style={{ width: busy ? undefined : (rows.length / 16) * 100 + "%" }}
        />
      </div>
      <div role="status">
        {busy
          ? "Reading receipts and historical state…"
          : rows.length
            ? summary(rows)
            : null}
      </div>
      {rows.length > 0 && (
        <div className="report-actions">
          <p>
            {checkedAt
              ? "Checked " + new Date(checkedAt).toLocaleString()
              : "No completed RPC report"}{" "}
            · {rows.length}/16 checks returned
          </p>
          <button className="quiet" onClick={download}>
            Download JSON report
          </button>
        </div>
      )}
      <ul>{results(false)}</ul>
      <h3>Protection Lab</h3>
      <p>
        Read-only simulations replay the creation request at block 34687620 with
        exact caps, one extra gas unit, one extra wei per gas and a wrong
        selector. They test policy decisions only. No transaction is sent and no
        quota change is measured.
      </p>
      <ul>{results(true)}</ul>
    </section>
  );
}
