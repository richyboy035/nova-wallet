import { formatUnits } from "viem";

export const SEPOLIA_EXPLORER = "https://eth-sepolia.blockscout.com";
const API = SEPOLIA_EXPLORER + "/api/v2";

type Address = { hash?: string } | null;
type TokenBalance = { token?: { address_hash?: string; name?: string; symbol?: string; decimals?: string | number; type?: string }; value?: string };
type Transaction = {
  hash?: string; from?: Address; to?: Address; value?: string; timestamp?: string;
  status?: string; block?: number; gas_used?: string; gas_price?: string;
  fee?: { value?: string }; method?: string | null;
};
type TokenTransfer = {
  transaction_hash?: string;
  from?: Address;
  to?: Address;
  token?: { name?: string; symbol?: string; decimals?: string | number };
  total?: { value?: string; decimals?: string | number };
  timestamp?: string;
};

export type WalletAsset = { symbol: string; name: string; amount: string; contractAddress: string };
export type WalletActivity = {
  hash: string; title: string; detail: string; amount: string;
  incoming: boolean; timestamp: number; status: "success" | "failed" | "pending";
  from: string; to: string; symbol: string; rawValue: string; decimals: number;
  blockNumber?: number; networkFee?: string; method?: string;
};

async function request<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(API + path, { signal, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Sepolia explorer request failed (" + response.status + ").");
  return response.json() as Promise<T>;
}

function amount(value: string, decimals: number): string {
  try {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 })
      .format(Number(formatUnits(BigInt(value || "0"), decimals)));
  } catch {
    return "0";
  }
}

function shortAddress(value?: string): string {
  return value ? value.slice(0, 6) + "…" + value.slice(-4) : "Contract interaction";
}

function timestamp(value?: string): number {
  const parsed = value ? Date.parse(value) : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function loadWalletAssets(address: string, signal: AbortSignal): Promise<WalletAsset[]> {
  const balances = await request<TokenBalance[]>("/addresses/" + address + "/token-balances", signal);
  return balances
    .filter((entry) => entry.token?.type === "ERC-20" && BigInt(entry.value || "0") > 0n)
    .map((entry) => {
      const decimals = Number(entry.token?.decimals ?? 18);
      return {
        symbol: entry.token?.symbol || "TOKEN",
        name: entry.token?.name || "Unknown token",
        amount: amount(entry.value || "0", Number.isFinite(decimals) ? decimals : 18),
        contractAddress: entry.token?.address_hash || "",
      };
    });
}

export async function loadWalletActivity(address: string, signal: AbortSignal): Promise<WalletActivity[]> {
  const wallet = address.toLowerCase();
  const rows = new Map<string, WalletActivity>();

  // Keep native transaction history independent from ERC-20 indexing. A token API
  // hiccup must never hide ETH transfers from the activity feed.
  const [nativeResult, tokenResult] = await Promise.allSettled([
    request<{ items?: Transaction[] }>("/addresses/" + address + "/transactions", signal),
    request<{ items?: TokenTransfer[] }>("/addresses/" + address + "/token-transfers?type=ERC-20", signal),
  ]);

  if (nativeResult.status === "fulfilled") {
    for (const tx of nativeResult.value.items || []) {
      if (!tx.hash) continue;
      const from = tx.from?.hash || "";
      const to = tx.to?.hash || "";
      const incoming = to.toLowerCase() === wallet && from.toLowerCase() !== wallet;
      const outgoing = from.toLowerCase() === wallet;
      rows.set(tx.hash, {
        hash: tx.hash,
        title: incoming ? "Received ETH" : outgoing ? "Sent ETH" : "Contract interaction",
        detail: incoming ? "From " + shortAddress(from) : outgoing ? "To " + shortAddress(to) : "With " + shortAddress(to),
        amount: (incoming ? "+" : outgoing ? "−" : "") + amount(tx.value || "0", 18) + " ETH",
        incoming,
        timestamp: timestamp(tx.timestamp),
        status: tx.status === "error" ? "failed" : tx.status === "pending" ? "pending" : "success",
        from, to, symbol: "ETH", rawValue: tx.value || "0", decimals: 18,
        blockNumber: tx.block,
        networkFee: tx.fee?.value ? amount(tx.fee.value, 18) + " ETH" : undefined,
        method: tx.method || "Native transfer",
      });
    }
  } else if (!signal.aborted) {
    throw nativeResult.reason instanceof Error ? nativeResult.reason : new Error("Could not load native Sepolia transactions.");
  }

  if (tokenResult.status === "fulfilled") {
    for (const transfer of tokenResult.value.items || []) {
      const hash = transfer.transaction_hash;
      if (!hash) continue;
      const from = transfer.from?.hash || "";
      const to = transfer.to?.hash || "";
      const incoming = to.toLowerCase() === wallet && from.toLowerCase() !== wallet;
      const symbol = transfer.token?.symbol || "TOKEN";
      const decimals = Number(transfer.token?.decimals ?? transfer.total?.decimals ?? 18);
      rows.set(hash + ":" + symbol, {
        hash,
        title: (incoming ? "Received " : "Sent ") + symbol,
        detail: incoming ? "From " + shortAddress(from) : "To " + shortAddress(to),
        amount: (incoming ? "+" : "−") + amount(transfer.total?.value || "0", Number.isFinite(decimals) ? decimals : 18) + " " + symbol,
        incoming,
        timestamp: timestamp(transfer.timestamp),
        status: "success",
        from, to, symbol, rawValue: transfer.total?.value || "0",
        decimals: Number.isFinite(decimals) ? decimals : 18,
        method: "ERC-20 transfer",
      });
    }
  }

  return [...rows.values()].sort((a, b) => b.timestamp - a.timestamp).slice(0, 20);
}

export type TransactionDetails = {
  hash: string; from: string; to: string; value: string;
  fee: string; blockNumber?: number; timestamp: number;
  status: "success" | "failed" | "pending"; method: string;
};

export async function loadTransactionDetails(hash: string, signal: AbortSignal): Promise<TransactionDetails> {
  const tx = await request<Transaction>("/transactions/" + hash, signal);
  const feeValue = tx.fee?.value;
  return {
    hash: tx.hash || hash,
    from: tx.from?.hash || "",
    to: tx.to?.hash || "",
    value: amount(tx.value || "0", 18) + " ETH",
    fee: feeValue ? amount(feeValue, 18) + " ETH" : "Not reported",
    blockNumber: tx.block,
    timestamp: timestamp(tx.timestamp),
    status: tx.status === "error" ? "failed" : tx.status === "pending" ? "pending" : "success",
    method: tx.method || "Contract / native transaction",
  };
}

export function formatActivityDate(value: number): string {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(value);
}
