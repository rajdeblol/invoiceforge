import { report } from "../app/api/review/report";
const rows = await report();
console.log(
  JSON.stringify(
    { checkedAt: new Date().toISOString(), chainId: 688689, rows },
    null,
    2,
  ),
);
if (rows.length !== 16 || rows.some((row) => row.status !== "Pass"))
  process.exitCode = 1;
