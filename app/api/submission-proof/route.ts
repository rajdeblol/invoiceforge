import { readFile } from "node:fs/promises";
import { join } from "node:path";
export async function GET() {
  const proof = await readFile(
    join(process.cwd(), "docs/SUBMISSION_PROOF.md"),
    "utf8",
  );
  return new Response(proof, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'inline; filename="SUBMISSION_PROOF.md"',
    },
  });
}
