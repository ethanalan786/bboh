"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import FdrSidebar from "@/components/front-desk-role/fdr-sidebar";
import { FdrDashboardHeader } from "@/components/front-desk-role/fdr-dashboard-header";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const MUTED = "text-neutral-500 dark:text-neutral-400";
const LINE = "border-neutral-200 dark:border-[#1e1e1e]";
const FIELD = "w-full rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-2.5 text-sm outline-none focus:border-[#668e2b] focus:ring-1 focus:ring-[#668e2b] dark:border-[#242424] dark:bg-[#1a1a1a]";
const PRIMARY = "h-10 rounded-full bg-[#668e2b] px-5 text-sm font-medium text-white hover:bg-[#557320] disabled:opacity-40";
const LOW = 5;

type Item = { id: string; productName: string; productSku: string; quantity: number; location: string; expiryDate?: string };

export default function Page() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [selected, setSelected] = useState<Item | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/auth/login");
    else if (status === "authenticated" && session?.user?.role === "ADMIN") router.push("/dashboard/admin");
  }, [status, session, router]);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/bistro/inventory");
      if (!res.ok) throw new Error();
      setItems(await res.json());
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const close = () => { setSelected(null); setAmount(""); setReason(""); setSaveError(""); };
  const change = Number(amount);
  const next = (selected?.quantity ?? 0) + change;
  const valid = amount !== "" && Number.isInteger(change) && change !== 0 && next >= 0;

  const save = async () => {
    if (!selected || !valid) return;
    setSaving(true);
    setSaveError("");
    const res = await fetch("/api/bistro/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selected.id, quantity: amount, reason, userId: session?.user?.id, userName: session?.user?.name || session?.user?.email }),
    }).catch(() => null);
    setSaving(false);
    if (!res?.ok) return setSaveError("Couldn’t save. Check the stock level before trying again.");
    close();
    load();
  };

  if (status === "loading") {
    return <div role="status" className={cn("flex h-screen items-center justify-center bg-white dark:bg-black", MUTED)}>Loading…</div>;
  }
  if (status === "unauthenticated") return null;

  const q = query.toLowerCase();
  const lowCount = items.filter((i) => i.quantity <= LOW).length;
  const shown = items.filter((i) => (!lowOnly || i.quantity <= LOW) && `${i.productName} ${i.productSku}`.toLowerCase().includes(q));

  return (
    <div className="flex h-screen overflow-hidden bg-white font-saprona text-neutral-900 dark:bg-black dark:text-neutral-100">
      <FdrSidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <FdrDashboardHeader placeholder="Search..." />
        <main className="flex-1 overflow-y-auto px-5 py-10 sm:px-10">
          <div className="mx-auto max-w-4xl space-y-6">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Bistro inventory</h1>

            <div className={cn("flex flex-wrap items-center gap-3 border-y py-4", LINE)}>
              <input aria-label="Search inventory" placeholder="Search by product or SKU" value={query} onChange={(e) => setQuery(e.target.value)} className={cn(FIELD, "min-w-48 flex-1")} />
              <button aria-pressed={lowOnly} onClick={() => setLowOnly(!lowOnly)}
                className={cn("h-10 rounded-full border px-4 text-sm", lowOnly ? "border-red-500 text-red-600 dark:text-red-400" : cn(LINE, MUTED))}>
                Running low: {lowCount}
              </button>
            </div>

            {loadError && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">Couldn’t load inventory. <button className="underline" onClick={load}>Try again</button></p>
            )}

            {loading ? (
              <p className={MUTED}>Loading inventory…</p>
            ) : shown.length === 0 ? (
              !loadError && <p className={MUTED}>{items.length ? "Nothing matches. Clear the search or filter." : "No inventory items yet."}</p>
            ) : (
              <ul className="divide-y divide-neutral-200 dark:divide-[#1e1e1e]">
                {shown.map((item) => {
                  const low = item.quantity <= LOW;
                  const lit = item.quantity <= 0 ? 0 : Math.min(12, Math.max(1, Math.round((item.quantity / (LOW * 3)) * 12)));
                  return (
                    <li key={item.id} className="relative flex flex-wrap items-center gap-x-8 gap-y-3 py-5 pl-5">
                      <span aria-hidden className={cn("absolute inset-y-5 left-0 w-0.5", low ? "bg-red-500" : "bg-neutral-200 dark:bg-[#1e1e1e]")} />
                      <div className="min-w-48 flex-1">
                        <p className="text-lg font-medium">{item.productName}</p>
                        <p className={cn("text-sm", MUTED)}>
                          {item.productSku}, {item.location}
                          {item.expiryDate && `, expires ${new Date(item.expiryDate).toLocaleDateString()}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span aria-hidden className="flex gap-0.5">
                          {Array.from({ length: 12 }, (_, n) => (
                            <i key={n} className={cn("h-4 w-1 rounded-sm", n >= lit ? "bg-neutral-200 dark:bg-[#242424]" : low ? "bg-red-500" : "bg-[#668e2b]")} />
                          ))}
                        </span>
                        <span className={cn("w-10 text-right text-lg tabular-nums", low && "text-red-600 dark:text-red-400")}>{item.quantity}</span>
                      </div>
                      <button onClick={() => setSelected(item)} className={cn("h-10 rounded-full border px-4 text-sm font-medium hover:border-[#668e2b]", LINE)}>
                        Adjust stock
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </main>
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && close()}>
        <DialogContent className={cn("bg-white text-neutral-900 dark:bg-[#0a0a0a] dark:text-neutral-100", LINE)}>
          <DialogHeader>
            <DialogTitle>Adjust stock: {selected?.productName}</DialogTitle>
          </DialogHeader>
          <label className="grid gap-1.5 text-sm">
            Change (use a minus sign to remove)
            <input type="number" step="1" className={FIELD} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <p className={cn("text-sm tabular-nums", next < 0 ? "text-red-600 dark:text-red-400" : MUTED)}>
            {next < 0 ? `Only ${selected?.quantity} in stock.` : `Current ${selected?.quantity ?? 0}, new ${next}`}
          </p>
          <label className="grid gap-1.5 text-sm">
            Reason
            <input className={FIELD} placeholder="Damaged, restocked, correction" value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          {saveError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{saveError}</p>}
          <button onClick={save} disabled={saving || !valid} className={PRIMARY}>{saving ? "Saving…" : "Save adjustment"}</button>
        </DialogContent>
      </Dialog>
    </div>
  );
}