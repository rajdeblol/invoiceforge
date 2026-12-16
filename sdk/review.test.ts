import { it, expect } from "vitest";
import assert from "node:assert/strict";
import { decision, summary } from "./review";
import { check } from "../app/api/review/report";
it("requires a passing positive control for a negative simulation", () => {
  expect(decision(false, false, undefined).status).toBe("Unavailable");
  expect(decision(false, false, false).status).toBe("Unavailable");
  expect(decision(false, false, true).status).toBe("Pass");
  expect(decision(true, false, false).status).toBe("Fail");
  expect(decision(false, true, true).status).toBe("Fail");
});
it("separates a mismatch from missing historical state", async () => {
  const meta = { name: "Receipt" };
  const rows = await Promise.all([
    check(meta, async () => "ok"),
    check(meta, async () => assert.fail("Wrong payer")),
    check(meta, async () => {
      throw Error("archive missing");
    }),
  ]);
  expect(rows.map((r) => r.status)).toEqual(["Pass", "Fail", "Unavailable"]);
  expect(summary(rows)).toBe("Pass 1 · Fail 1 · Unavailable 1");
});
