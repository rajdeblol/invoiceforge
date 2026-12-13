"use client";

import { useRef, useEffect, useState, type FormEvent } from "react";
import {
  createPublicClient,
  createWalletClient,
  custom,
  defineChain,
  http,
  getAddress,
  parseUnits,
  formatUnits,
  encodeFunctionData,
  decodeEventLog,
  recoverAddress,
  keccak256,
  stringToHex,
  parseAbi,
  type Address,
  type Hex,
  type EIP1193Provider,
} from "viem";
import { guardedSend } from "../sdk/guardedSend";
import Evidence from "./Evidence";
import { Pool } from "./Pool";
import { Artwork, Guide, Journey, Icon, tabs, type Section } from "./Workspace";
import deployment from "../deployments.json";
import escrowAbi from "../sdk/InvoiceEscrow.json";
import sponsorAbi from "../sdk/InvoiceForgeSponsor.json";

const chain = defineChain({
  id: 688689,
  name: "Pharos Atlantic",
  nativeCurrency: { name: "PHRS", symbol: "PHRS", decimals: 18 },
  rpcUrls: { default: { http: ["https://atlantic.dplabs-internal.com"] } },
  testnet: true,
});
const rpc = chain.rpcUrls.default.http[0];
const reader = createPublicClient({
  chain,
  transport: http(rpc, { retryCount: 1 }),
});
const escrow = getAddress(deployment.InvoiceEscrow);
const sponsor = getAddress(deployment.InvoiceForgeSponsor);
const explorer = "https://atlantic.pharosscan.xyz";
const tokenAbi = parseAbi([
  "function decimals() view returns(uint8)",
  "function allowance(address,address) view returns(uint256)",
  "function approve(address,uint256) returns(bool)",
]);
type Milestone = {
  amount: bigint;
  delivered: boolean;
  approved: boolean;
  released: boolean;
};
type Invoice = {
  id: number;
  creator: Address;
  client: Address;
  total: bigint;
  due: bigint;
  funded: boolean;
  cancelled: boolean;
  milestones: Milestone[];
};
type Notice = {
  kind: "success" | "error" | "pending";
  text: string;
  hash?: Hex;
  detail?: string;
};

const short = (value: string) => value.slice(0, 6) + "…" + value.slice(-4);
const same = (a?: string, b?: string) =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase();
function status(invoice: Invoice) {
  if (invoice.milestones.every((m) => m.released)) return "Released";
  if (invoice.cancelled) return "Cancelled";
  if (invoice.milestones.some((m) => m.approved && !m.released))
    return "Approved";
  if (invoice.milestones.some((m) => m.delivered && !m.released))
    return "Delivered";
  return invoice.funded ? "Funded" : "Draft";
}
function friendly(error: unknown): Notice {
  const detail = error instanceof Error ? error.message : String(error);
  let text = "Transaction failed. Please try again.";
  if (/Wallet changed/i.test(detail))
    text = "Your wallet changed. Check the active account before continuing.";
  else if (/invalidaddress|not a valid address/i.test(detail))
    text = "Enter a valid client wallet address.";
  else if (/water.level/i.test(detail))
    text = "The sponsor pool needs more funds. Check Quota & Sponsorship.";
  else if (/reject|denied.*user|user.*denied|4001/i.test(detail))
    text = "Wallet request cancelled.";
  else if (
    /water.level|vault is below|insufficient.*budget|credit|funding|balance/i.test(
      detail,
    )
  )
    text =
      "Not enough sponsor balance. Please try again after the pool is funded.";
  else if (/cooldown/i.test(detail))
    text = "Please wait for your sponsorship cooldown to finish.";
  else if (/simulate|simulation|revert|policy/i.test(detail))
    text =
      "This action is unavailable. Refresh the invoice and check your sponsorship allowance.";
  else if (/raw digest|eth_sign|unsupported.*method/i.test(detail))
    text =
      "Your wallet does not support sponsored signing. See wallet support in Challenge evidence.";
  else if (/install.*wallet/i.test(detail))
    text = "Open InvoiceForge in a browser with an Ethereum wallet.";
  else if (/fetch|network|timeout|HTTP/i.test(detail))
    text = "Could not reach the network. Please try again.";
  const hash = detail.match(/(?:Check |revert: )(0x[0-9a-f]{64})/i)?.[1] as
    | Hex
    | undefined;
  return {
    kind: "error",
    text:
      hash && !/water.level/i.test(detail)
        ? "Transaction status needs checking. Open the transaction before retrying."
        : text,
    detail,
    hash,
  };
}
export default function Page() {
  const quotaRequest = useRef(0);
  const [account, setAccount] = useState<Address>();
  const [section, setSection] = useState<Section>("invoices");
  const [items, setItems] = useState<Invoice[]>([]);
  const [selected, setSelected] = useState<number>();
  const [notice, setNotice] = useState<Notice>();
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [decimals, setDecimals] = useState(6);
  const [quota, setQuota] = useState<{
    credit: bigint;
    used: bigint;
    limit: bigint;
    readyAt: bigint;
  }>();
  const [amounts, setAmounts] = useState(["", ""]);
  const [approval, setApproval] = useState<bigint>(0n);
  const active = items.find((i) => i.id === selected);
  const owned = account
    ? items.filter((i) => same(account, i.creator) || same(account, i.client))
    : [];
  const money = (amount: bigint) =>
    Number(formatUnits(amount, decimals)).toLocaleString("en-US", {
      maximumFractionDigits: decimals,
    });
  const provider = () =>
    (window as Window & { ethereum?: EIP1193Provider }).ethereum;

  async function wallet() {
    const ethereum = provider();
    if (!ethereum) throw Error("Install an Ethereum wallet.");
    const client = createWalletClient({ chain, transport: custom(ethereum) });
    const [user] = await client.requestAddresses();
    if (!user) throw Error("Wallet request cancelled");
    if ((await client.getChainId()) !== 688689) {
      try {
        await client.switchChain({ id: 688689 });
      } catch (e) {
        if ((e as { code?: number }).code !== 4902) throw e;
        await client.addChain({ chain });
        await client.switchChain({ id: 688689 });
      }
    }
    if (!account) setAccount(user);
    return { client, user };
  }
  async function connect() {
    setBusy(true);
    setNotice({ kind: "pending", text: "Connecting your wallet…" });
    try {
      await wallet();
      setNotice({ kind: "success", text: "Wallet connected" });
    } catch (e) {
      setNotice(friendly(e));
    } finally {
      setBusy(false);
    }
  }
  async function refreshQuota(user: Address) {
    const request = ++quotaRequest.current;
    const block = await reader.getBlock();
    const [record, duration, readyAt, allowance] = await Promise.all([
      reader.readContract({
        address: sponsor,
        abi: sponsorAbi,
        functionName: "users",
        args: [user],
        blockNumber: block.number,
      }),
      reader.readContract({
        address: sponsor,
        abi: sponsorAbi,
        functionName: "epochSeconds",
        blockNumber: block.number,
      }),
      reader.readContract({
        address: sponsor,
        abi: sponsorAbi,
        functionName: "nextCallAt",
        args: [user],
        blockNumber: block.number,
      }),
      reader.readContract({
        address: getAddress(deployment.TestUSD),
        abi: tokenAbi,
        functionName: "allowance",
        args: [user, escrow],
        blockNumber: block.number,
      }),
    ]);
    const [limit, credit, epoch, used] = record as [
      bigint,
      bigint,
      bigint,
      bigint,
    ];
    if (request !== quotaRequest.current) return;
    setQuota({
      limit,
      credit,
      used: epoch === block.timestamp / (duration as bigint) ? used : 0n,
      readyAt: readyAt as bigint,
    });
    setApproval(allowance);
  }
  async function load(manual = false) {
    setLoading(true);
    setLoadError("");
    try {
      const blockNumber = await reader.getBlockNumber();
      const count = (await reader.readContract({
        address: escrow,
        abi: escrowAbi,
        functionName: "count",
        blockNumber,
      })) as bigint;
      const tokenDecimals = await reader.readContract({
        address: getAddress(deployment.TestUSD),
        abi: tokenAbi,
        functionName: "decimals",
        blockNumber,
      });
      setDecimals(tokenDecimals);
      const records: Invoice[] = [];
      // Bounded batches keep public RPC usage predictable as the escrow grows.
      for (let first = 1; first <= Number(count); first += 8) {
        const batch = await Promise.all(
          Array.from(
            { length: Math.min(8, Number(count) - first + 1) },
            async (_, index) => {
              const id = first + index;
              const [record, milestones] = await Promise.all([
                reader.readContract({
                  address: escrow,
                  abi: escrowAbi,
                  functionName: "invoices",
                  args: [BigInt(id)],
                  blockNumber,
                }),
                reader.readContract({
                  address: escrow,
                  abi: escrowAbi,
                  functionName: "getMilestones",
                  args: [BigInt(id)],
                  blockNumber,
                }),
              ]);
              const [creator, client, total, due, , funded, cancelled] =
                record as [
                  Address,
                  Address,
                  bigint,
                  bigint,
                  string,
                  boolean,
                  boolean,
                ];
              return {
                id,
                creator,
                client,
                total,
                due,
                funded,
                cancelled,
                milestones: milestones as Milestone[],
              };
            },
          ),
        );
        records.push(...batch);
      }
      setItems(records.reverse());
      if (manual) setNotice({ kind: "success", text: "Invoices refreshed" });
    } catch {
      setLoadError("Could not refresh your invoices. Please try again.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    if (account) void load();
  }, [account]);
  useEffect(() => {
    const ethereum = provider() as
      | (EIP1193Provider & {
          on?: (event: string, listener: (accounts: string[]) => void) => void;
          removeListener?: (
            event: string,
            listener: (accounts: string[]) => void,
          ) => void;
        })
      | undefined;
    const changed = (accounts: string[]) => {
      if (!account || same(accounts[0], account)) return;
      quotaRequest.current++;
      setAccount(accounts[0] ? getAddress(accounts[0]) : undefined);
      setQuota(undefined);
      setApproval(0n);
      setSelected(undefined);
      setNotice({
        kind: "success",
        text: accounts.length ? "Wallet switched" : "Wallet disconnected",
      });
      window.history.replaceState(null, "", "#invoices");
      setSection("invoices");
    };
    ethereum?.on?.("accountsChanged", changed);
    return () => ethereum?.removeListener?.("accountsChanged", changed);
  }, [account]);
  useEffect(() => {
    if (account) void refreshQuota(account).catch(() => setQuota(undefined));
  }, [account]);

  async function sponsored(data: Hex) {
    const { client, user } = await wallet();
    if (!same(user, account)) throw Error("Wallet changed");
    return guardedSend(
      rpc,
      user,
      sponsor,
      escrow,
      data,
      {
        sign: async ({ hash }) => {
          const signature = await client.request({
            method: "eth_sign",
            params: [user, hash],
          });
          if (!same(await recoverAddress({ hash, signature }), user))
            throw Error("Wallet does not support raw digest signing.");
          return signature;
        },
      },
      (stage, hash) =>
        setNotice({
          kind: "pending",
          text:
            stage === "checking"
              ? "Checking sponsorship…"
              : stage === "signing"
                ? "Confirm the request in your wallet…"
                : "Waiting for confirmation…",
          hash,
        }),
    );
  }
  async function updateAfter(receipt: { transactionHash: Hex }, text: string) {
    setNotice({ kind: "success", text, hash: receipt.transactionHash });
    await load();
    if (account) await refreshQuota(account).catch(() => setQuota(undefined));
  }
  async function action(name: string, id: number, index?: number) {
    setBusy(true);
    setNotice({ kind: "pending", text: "Preparing your request…" });
    try {
      const data = encodeFunctionData({
        abi: escrowAbi,
        functionName: name,
        args: index === undefined ? [BigInt(id)] : [BigInt(id), BigInt(index)],
      });
      const receipt = await sponsored(data);
      const messages: Record<string, string> = {
        fundEscrow: "Escrow funded successfully",
        markDelivered: "Milestone marked delivered",
        approveMilestone: "Milestone approved",
        releaseMilestone: "Payment released",
        cancelInvoice: "Invoice cancelled. Remaining funds refunded.",
      };
      await updateAfter(receipt, messages[name]);
    } catch (e) {
      setNotice(friendly(e));
    } finally {
      setBusy(false);
    }
  }
  async function approveToken(invoice: Invoice) {
    setBusy(true);
    setNotice({ kind: "pending", text: "Preparing your request…" });
    try {
      const { client, user } = await wallet();
      if (!same(user, account)) throw Error("Wallet changed");
      const data = encodeFunctionData({
        abi: tokenAbi,
        functionName: "approve",
        args: [escrow, invoice.total],
      });
      setNotice({
        kind: "pending",
        text: "Approve tUSD spending in your wallet. This setup step uses your gas.",
      });
      await reader.call({
        to: getAddress(deployment.TestUSD),
        account: user,
        data,
      });
      const hash = await client.sendTransaction({
        account: user,
        to: getAddress(deployment.TestUSD),
        data,
      });
      setNotice({ kind: "pending", text: "Waiting for confirmation…", hash });
      const receipt = await reader.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw Error("Approval failed");
      await updateAfter(
        receipt,
        "tUSD approved. You can now fund this invoice.",
      );
    } catch (e) {
      setNotice(friendly(e));
    } finally {
      setBusy(false);
    }
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice({ kind: "pending", text: "Preparing your request…" });
    try {
      const form = new FormData(event.currentTarget);
      const clientAddress = getAddress(String(form.get("client")).trim());
      if (same(clientAddress, account))
        throw Error(
          "The client must use a different wallet from the freelancer.",
        );
      const due = BigInt(
        Math.floor(
          new Date(String(form.get("due")) + "T23:59:59Z").getTime() / 1000,
        ),
      );
      if (due <= BigInt(Math.floor(Date.now() / 1000)))
        throw Error("Choose a future due date.");
      const values = amounts.map((value) => {
        if (
          !/^\d+(\.\d+)?$/.test(value.trim()) ||
          (value.split(".")[1]?.length ?? 0) > decimals
        )
          throw Error("Enter a valid amount for every milestone.");
        const amount = parseUnits(value, decimals);
        if (amount <= 0n)
          throw Error("Milestone amounts must be greater than zero.");
        return amount;
      });
      const data = encodeFunctionData({
        abi: escrowAbi,
        functionName: "createInvoice",
        args: [
          clientAddress,
          values,
          due,
          keccak256(stringToHex(String(form.get("description")))),
        ],
      });
      const receipt = await sponsored(data);
      const created = receipt.logs
        .filter((l) => same(l.address, escrow))
        .flatMap((log) => {
          try {
            return [
              decodeEventLog({
                abi: parseAbi([
                  "event InvoiceCreated(uint256 indexed id,address indexed creator,address indexed client,uint256 total)",
                ]),
                data: log.data,
                topics: log.topics,
              }),
            ];
          } catch {
            return [];
          }
        });
      const eventLog = created.find(
        (log) => log.eventName === "InvoiceCreated",
      );
      const id = eventLog ? eventLog.args.id : undefined;
      await updateAfter(receipt, "Invoice created");
      window.history.replaceState(null, "", "#invoices");
      setSection("invoices");
      setAmounts(["", ""]);
      window.scrollTo(0, 0);
      if (id) setSelected(Number(id));
    } catch (e) {
      const detail = e instanceof Error ? e.message : "";
      setNotice(
        /client must|future due|valid amount|greater than zero/.test(detail)
          ? { kind: "error", text: detail }
          : friendly(e),
      );
    } finally {
      setBusy(false);
    }
  }
  const selectedStatus = active ? status(active) : "";
  const isCreator = active && same(account, active.creator);
  const isClient = active && same(account, active.client);
  useEffect(() => {
    function readTab() {
      const next =
        tabs.find(([id]) => "#" + id === window.location.hash)?.[0] ??
        "invoices";
      setSection(next);
      setSelected(undefined);
    }
    readTab();
    window.addEventListener("hashchange", readTab);
    window.addEventListener("popstate", readTab);
    return () => {
      window.removeEventListener("hashchange", readTab);
      window.removeEventListener("popstate", readTab);
    };
  }, []);
  function go(next: Section) {
    if (busy) return;
    if (section !== next) window.history.pushState(null, "", "#" + next);
    setSection(next);
    setSelected(undefined);
    window.scrollTo(0, 0);
  }
  function disconnect() {
    quotaRequest.current++;
    setAccount(undefined);
    setQuota(undefined);
    setApproval(0n);
    go("invoices");
    setNotice({
      kind: "success",
      text: "Wallet disconnected from InvoiceForge",
    });
  }
  useEffect(() => {
    if (notice?.kind !== "success" || notice.hash) return;
    const timer = setTimeout(() => setNotice(undefined), 4200);
    return () => clearTimeout(timer);
  }, [notice]);
  const connectButton = (
    <button disabled={busy} onClick={connect}>
      <Icon name="wallet" />
      Connect Wallet
    </button>
  );
  const landing = section === "invoices" && !account;
  const low =
    quota &&
    (quota.credit <= 450000000000000n || quota.limit <= quota.used + 1n);
  return (
    <div className="product">
      <header className="mast-inner">
        <a className="brand" href="/">
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
            <path
              fill="currentColor"
              d="M2 9 17 1l14 7-15 8zM2 13l14 7 10-5v6l-10 5L2 19zm0 10 10 5v4L2 27z"
            />
          </svg>
          InvoiceForge
        </a>
        <span className="network-id">Pharos Atlantic · 688689</span>
        {account ? (
          <div className="actions">
            <span>{short(account)}</span>
            <button disabled={busy} className="quiet" onClick={disconnect}>
              Disconnect
            </button>
          </div>
        ) : (
          connectButton
        )}
      </header>
      <nav className="product-tabs" aria-label="Workspace">
        {tabs.map(([key, name, icon]) => (
          <button
            key={key}
            aria-current={section === key ? "page" : undefined}
            disabled={busy}
            onClick={() => go(key)}
          >
            <Icon name={icon} />
            {name}
          </button>
        ))}
      </nav>
      {notice && (
        <div
          className={"notice " + notice.kind}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          <div className="notice-copy">
            {notice.kind === "pending" && <i className="spinner" aria-hidden />}
            <strong>{notice.text}</strong>
            {notice.hash && (
              <a
                href={explorer + "/tx/" + notice.hash}
                target="_blank"
                rel="noreferrer"
              >
                View transaction ↗
              </a>
            )}
            {section === "evidence" && notice.detail && (
              <details>
                <summary>Technical details</summary>
                <pre>{notice.detail}</pre>
              </details>
            )}
          </div>
          {notice.kind !== "pending" && (
            <button
              className="dismiss"
              aria-label="Dismiss message"
              onClick={() => setNotice(undefined)}
            >
              ×
            </button>
          )}
        </div>
      )}

      <div className="screen" key={section}>
        {!landing && (
          <div className="intro">
            <h1>
              {section === "evidence"
                ? "Challenge Evidence"
                : section === "invoices"
                  ? "Invoice dashboard"
                  : tabs.find((t) => t[0] === section)?.[1]}
            </h1>
            <p>
              {section === "guide"
                ? "Follow a payment from the first agreement to the final release."
                : section === "quota"
                  ? "Check whether the sponsor can cover your next invoice action."
                  : section === "create"
                    ? "Set your terms in tUSD test tokens. Sponsorship is awaiting funding."
                    : section === "evidence"
                      ? "Review payments, wallet limits and gas fees on Pharos Atlantic."
                      : "Manage your work and payments in tUSD test tokens."}
            </p>
          </div>
        )}
        {landing ? (
          <>
            <section className="hero">
              <Artwork />
              <div className="pitch">
                <div className="kicker">
                  <Icon name="proof" /> Milestone escrow
                </div>
                <h1>
                  Get paid as you
                  <br />
                  <em>deliver work.</em>
                </h1>
                <p>
                  Split invoices into milestones. Clients fund escrow upfront
                  and release payment as they approve your work.
                </p>
                <div className="actions">
                  {connectButton}
                  <button className="quiet" onClick={() => go("evidence")}>
                    View proofs <Icon name="arrow" />
                  </button>
                </div>
                <small>
                  Connect to create or manage invoices · Test payments in tUSD
                </small>
              </div>
            </section>
            <Journey go={go} />
            <button className="review" onClick={() => go("evidence")}>
              <Icon name="proof" />
              <span>
                Challenge evidence
                <small>
                  Explore gas fees, quota checks and payment receipts
                </small>
              </span>
              <Icon name="arrow" />
            </button>
          </>
        ) : section === "guide" ? (
          <Guide go={go} />
        ) : section === "quota" ? (
          <>
            <Pool
              refresh={() => {
                if (account)
                  void refreshQuota(account).catch(() => setQuota(undefined));
              }}
            />
            <section className="allowance">
              <h2>Your wallet quota</h2>
              {!account ? (
                <>
                  <p>
                    Connect your wallet to see your gas credit and remaining
                    calls.
                  </p>
                  {connectButton}
                </>
              ) : quota ? (
                <>
                  <span className={"badge " + (low ? "waiting" : "positive")}>
                    {low ? "Low allowance" : "Credit available"}
                  </span>
                  <h3>{formatUnits(quota.credit, 18)} PHRS remaining</h3>
                  <p>
                    {String(quota.used)} of {String(quota.limit)} calls used
                    this period · Each wallet has a separate limit.
                  </p>
                  <progress
                    value={Number(quota.used)}
                    max={Number(quota.limit) || 1}
                    aria-label="Calls used"
                  />
                  {quota.readyAt > BigInt(Math.floor(Date.now() / 1000)) && (
                    <p>
                      Cooldown until{" "}
                      {new Date(
                        Number(quota.readyAt) * 1000,
                      ).toLocaleTimeString()}
                      . Refresh status to check again.
                    </p>
                  )}
                </>
              ) : (
                <p>Allowance unavailable. Refresh status to retry.</p>
              )}
            </section>
          </>
        ) : section === "evidence" ? (
          <Evidence />
        ) : section === "create" ? (
          <div className="create-layout">
            <form className="invoice-form" onSubmit={create}>
              <fieldset disabled={busy}>
                <h2>Invoice details</h2>
                <label>
                  Client wallet address
                  <input
                    name="client"
                    required
                    placeholder="0x…"
                    autoComplete="off"
                  />
                </label>
                <label>
                  Project description
                  <input
                    name="description"
                    required
                    maxLength={500}
                    placeholder="e.g. Website design and development"
                  />
                </label>
                <label>
                  Payment due date
                  <input
                    type="date"
                    name="due"
                    required
                    min={new Date(Date.now() + 86400000)
                      .toISOString()
                      .slice(0, 10)}
                  />
                </label>
                <div className="sectionhead">
                  <h2>Payment milestones</h2>
                  <span className="muted">tUSD</span>
                </div>
                {amounts.map((amount, index) => (
                  <div className="milestone-input" key={index}>
                    <label>
                      Milestone {index + 1} amount
                      <input
                        aria-label={"Milestone " + (index + 1) + " amount"}
                        inputMode="decimal"
                        required
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) =>
                          setAmounts(
                            amounts.map((v, i) =>
                              i === index ? e.target.value : v,
                            ),
                          )
                        }
                      />
                    </label>
                    {amounts.length > 1 && (
                      <button
                        type="button"
                        className="quiet"
                        aria-label={"Remove milestone " + (index + 1)}
                        onClick={() =>
                          setAmounts(amounts.filter((_, i) => i !== index))
                        }
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="text-link"
                  disabled={amounts.length >= 24}
                  onClick={() => setAmounts([...amounts, ""])}
                >
                  + Add milestone
                </button>
                <div className="form-total">
                  <span>Invoice total</span>
                  <strong>
                    {amounts
                      .reduce((sum, a) => sum + (Number(a) || 0), 0)
                      .toLocaleString("en-US", {
                        maximumFractionDigits: decimals,
                      })}{" "}
                    tUSD
                  </strong>
                </div>
                <div className="actions">
                  {account ? (
                    <button type="submit">Create invoice →</button>
                  ) : (
                    <button type="button" onClick={connect}>
                      Connect Wallet to create
                    </button>
                  )}
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => go("invoices")}
                  >
                    Cancel
                  </button>
                </div>
              </fieldset>
            </form>
            <aside className="create-help">
              <h3>How payments work</h3>
              <ol>
                <li>Your client deposits the invoice amount into escrow.</li>
                <li>You mark a milestone delivered when the work is ready.</li>
                <li>Your client approves it, then payment can be released.</li>
              </ol>
              <p>
                The project description is stored as a fingerprint. Keep your
                original project agreement.
              </p>
            </aside>
          </div>
        ) : active ? (
          <div className="invoice-detail">
            <button
              className="text-link"
              onClick={() => setSelected(undefined)}
            >
              ← All invoices
            </button>
            <div className="detail-head">
              <div>
                <h2>Invoice #{active.id}</h2>
                <p>
                  Due{" "}
                  {new Date(Number(active.due) * 1000).toLocaleDateString(
                    "en-GB",
                    { day: "numeric", month: "short", year: "numeric" },
                  )}
                </p>
              </div>
              <span
                className={
                  "badge " +
                  (selectedStatus === "Released"
                    ? "positive"
                    : selectedStatus === "Cancelled"
                      ? "neutral"
                      : "waiting")
                }
              >
                {selectedStatus}
              </span>
            </div>
            <div className="detail-summary">
              <div>
                <span>Invoice total</span>
                <strong>{money(active.total)} tUSD</strong>
              </div>
              <div>
                <span>Released to freelancer</span>
                <strong>
                  {money(
                    active.milestones
                      .filter((m) => m.released)
                      .reduce((s, m) => s + m.amount, 0n),
                  )}{" "}
                  tUSD
                </strong>
              </div>
              <div>
                <span>Your role</span>
                <strong>
                  {isCreator ? "Freelancer" : isClient ? "Client" : "Viewer"}
                </strong>
              </div>
            </div>
            <ol className="timeline" aria-label="Invoice progress">
              {["Created", "Funded", "Delivered", "Approved", "Released"].map(
                (label, index) => {
                  const reached = [
                    true,
                    active.funded,
                    active.milestones.every((m) => m.delivered),
                    active.milestones.every((m) => m.approved),
                    active.milestones.every((m) => m.released),
                  ][index];
                  return (
                    <li key={label} className={reached ? "complete" : ""}>
                      <span>{reached ? "✓" : "·"}</span>
                      {label}
                    </li>
                  );
                },
              )}
            </ol>
            <div className="participants">
              <p>
                Freelancer{" "}
                <a href={explorer + "/address/" + active.creator}>
                  {short(active.creator)}
                </a>
              </p>
              <p>
                Client{" "}
                <a href={explorer + "/address/" + active.client}>
                  {short(active.client)}
                </a>
              </p>
            </div>
            {isClient && !active.funded && !active.cancelled && (
              <div className="funding-callout">
                <h3>Fund this project</h3>
                <p>
                  Deposit {money(active.total)} tUSD. Approve the token once
                  before funding escrow. The approval step uses your wallet’s
                  gas.
                </p>
                <div className="actions">
                  {approval < active.total ? (
                    <button
                      disabled={busy}
                      onClick={() => approveToken(active)}
                    >
                      Approve tUSD to fund escrow
                    </button>
                  ) : (
                    <button
                      disabled={busy}
                      onClick={() => action("fundEscrow", active.id)}
                    >
                      Fund escrow
                    </button>
                  )}
                </div>
              </div>
            )}
            <h3>Milestones</h3>
            <div className="milestone-list">
              {active.milestones.map((m, index) => (
                <article key={index}>
                  <div>
                    <h4>Milestone {index + 1}</h4>
                    <span
                      className={
                        "badge " +
                        (m.released
                          ? "positive"
                          : m.delivered
                            ? "waiting"
                            : "neutral")
                      }
                    >
                      {m.released
                        ? "Released"
                        : m.approved
                          ? "Approved"
                          : m.delivered
                            ? "Delivered"
                            : "Pending"}
                    </span>
                  </div>
                  <strong>{money(m.amount)} tUSD</strong>
                  <div className="actions">
                    {!active.cancelled && active.funded && (
                      <>
                        {isCreator && !m.delivered && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              action("markDelivered", active.id, index)
                            }
                          >
                            Mark delivered
                          </button>
                        )}
                        {isClient && m.delivered && !m.approved && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              action("approveMilestone", active.id, index)
                            }
                          >
                            Approve milestone
                          </button>
                        )}
                        {(isClient || isCreator) &&
                          m.approved &&
                          !m.released && (
                            <button
                              disabled={busy}
                              onClick={() =>
                                action("releaseMilestone", active.id, index)
                              }
                            >
                              Release payment
                            </button>
                          )}
                      </>
                    )}
                    {m.released && (
                      <span className="paid-note">Payment completed</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
            {isClient &&
              !active.cancelled &&
              !active.milestones.every((m) => m.released) && (
                <details className="cancel-section">
                  <summary>Cancel this invoice</summary>
                  <p>
                    Refunds the remaining undelivered amount. Delivered
                    milestones must be settled first.
                  </p>
                  <button
                    className="quiet"
                    disabled={
                      busy ||
                      active.milestones.some((m) => m.delivered && !m.released)
                    }
                    onClick={() => {
                      if (
                        window.confirm(
                          "Cancel this invoice and refund its remaining undelivered funds?",
                        )
                      )
                        void action("cancelInvoice", active.id);
                    }}
                  >
                    Cancel and refund remaining funds
                  </button>
                </details>
              )}
          </div>
        ) : (
          <section className="invoice-overview">
            <div className="sectionhead">
              <div>
                <h2>Your invoices</h2>
                <p>
                  {account
                    ? "Invoices you created or received."
                    : "Connect your wallet to view invoices you created or received."}
                </p>
              </div>
              <div className="actions">
                <button
                  className="quiet"
                  disabled={loading || busy}
                  onClick={() => load(true)}
                >
                  {loading ? "Refreshing…" : "Refresh invoices"}
                </button>
                {account && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      go("create");
                      setNotice(undefined);
                    }}
                  >
                    Create new invoice +
                  </button>
                )}
              </div>
            </div>
            {loadError && (
              <p className="problem" role="alert">
                {loadError}
              </p>
            )}
            {loading ? (
              <div role="status" className="skeleton">
                Loading your invoices…
              </div>
            ) : loadError ? null : owned.length === 0 ? (
              <div className="empty-state">
                <h3>No invoices yet</h3>
                <p>
                  Create your first invoice and agree on payment milestones with
                  your client.
                </p>
                <button disabled={busy} onClick={() => go("create")}>
                  Create new invoice
                </button>
              </div>
            ) : (
              <div className="invoice-grid">
                {owned.map((invoice) => (
                  <button
                    className="invoice-card"
                    key={invoice.id}
                    onClick={() => {
                      setSelected(invoice.id);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <div className="card-top">
                      <span>Invoice #{invoice.id}</span>
                      <span
                        className={
                          "badge " +
                          (status(invoice) === "Released"
                            ? "positive"
                            : status(invoice) === "Cancelled"
                              ? "neutral"
                              : "waiting")
                        }
                      >
                        {status(invoice)}
                      </span>
                    </div>
                    <strong>
                      {money(invoice.total)} <small>tUSD</small>
                    </strong>
                    {same(account, invoice.client) && (
                      <p>Freelancer · {short(invoice.creator)}</p>
                    )}
                    <p>
                      Client · {short(invoice.client)} · Due{" "}
                      {new Date(Number(invoice.due) * 1000).toLocaleDateString(
                        "en-GB",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "UTC",
                        },
                      )}
                    </p>
                    <b>
                      {
                        {
                          Draft: same(account, invoice.client)
                            ? "Fund escrow"
                            : "Awaiting client funds",
                          Funded: same(account, invoice.creator)
                            ? "Mark work delivered"
                            : "Awaiting delivery",
                          Delivered: same(account, invoice.client)
                            ? "Review delivery"
                            : "Awaiting approval",
                          Approved: "Release payment",
                          Released: "View payment",
                          Cancelled: "View details",
                        }[status(invoice)]
                      }
                    </b>
                    <div className="card-bottom">
                      <span>
                        {invoice.milestones.filter((m) => m.released).length} of{" "}
                        {invoice.milestones.length} milestones paid
                      </span>
                      <span aria-hidden>→</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
