export type Check = {
  name: string;
  status: "Pass" | "Fail" | "Unavailable";
  detail: string;
  block?: string;
  simulation?: boolean;
};
export const labCases = [
  { name: "Both caps exact", gas: 500000, price: 2000000000, expected: true },
  { name: "Gas limit +1", gas: 500001, price: 2000000000, expected: false },
  { name: "Price cap +1 wei", gas: 500000, price: 2000000001, expected: false },
  {
    name: "Wrong selector",
    gas: 500000,
    price: 2000000000,
    expected: false,
    selector: "0xffffffff",
  },
];
export function decision(
  expected: boolean,
  actual: boolean,
  control: boolean | undefined,
): Pick<Check, "status" | "detail"> {
  const detail =
    "Expected " +
    (expected ? "approval" : "decline") +
    " · " +
    (actual ? "approved" : "declined");
  if (actual !== expected) return { status: "Fail", detail };
  if (!expected && control !== true)
    return { status: "Unavailable", detail: detail + " · no passing control" };
  return { status: "Pass", detail };
}
export function summary(rows: Check[]) {
  return (["Pass", "Fail", "Unavailable"] as const)
    .map(
      (status) =>
        status + " " + rows.filter((row) => row.status === status).length,
    )
    .join(" · ");
}
