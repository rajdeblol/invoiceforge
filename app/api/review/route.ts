import { report } from "./report";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
let pending: ReturnType<typeof report> | undefined;
export async function GET() {
  pending ??= report().finally(() => {
    pending = undefined;
  });
  return Response.json(await pending, {
    headers: { "Cache-Control": "no-store" },
  });
}
