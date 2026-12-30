"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type Tone = "ok" | "warn" | "bad";
const text = { ok: "text-emerald-400", warn: "text-amber-400", bad: "text-red-400" };
const edge = { ok: "bg-emerald-400", warn: "bg-amber-400", bad: "bg-red-400" };

export const primary = "h-10 rounded-full bg-white px-5 text-sm font-medium text-black hover:bg-white/85 disabled:opacity-40";
export const quiet = "h-10 rounded-full border border-white/10 px-4 text-sm text-white/70 hover:bg-white/5 disabled:opacity-40";
export const field = "h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white outline-none focus:border-white/40";

const nav = [["sales", "Sales"], ["products", "Products"], ["inventory", "Inventory"], ["customers", "Customers"], ["square-sync", "Square"]];

export function Shell({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const path = usePathname();
  const [squareDialogOpen, setSquareDialogOpen] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/auth/login");
    else if (status === "authenticated" && session?.user?.role !== "ADMIN") router.push("/dashboard/front-desk-role");
  }, [status, session, router]);

  const handleSquareClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setSquareDialogOpen(true);
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex items-center gap-3 overflow-x-auto border-b border-white/10 px-4">
          <SidebarTrigger />
          <nav aria-label="Burn Box Bistro" className="flex gap-6 text-sm">
            {nav.map(([slug, label]) => (
              slug === "square-sync" ? (
                <button
                  key={slug}
                  onClick={handleSquareClick}
                  disabled
                  className={`whitespace-nowrap border-b-2 py-4 ${path.endsWith(slug) ? "border-white text-white" : "border-transparent text-white/40 cursor-not-allowed opacity-50"}`}
                >
                  {label}
                </button>
              ) : (
                <Link key={slug} href={`/dashboard/admin/bistro/${slug}`}
                  className={`whitespace-nowrap border-b-2 py-4 ${path.endsWith(slug) ? "border-white text-white" : "border-transparent text-white/40 hover:text-white"}`}>
                  {label}
                </Link>
              )
            ))}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-4xl font-semibold tracking-tight text-white">{title}</h1>
            <div className="flex gap-2">{action}</div>
          </div>
          {children}
        </main>
      </SidebarInset>

      <Dialog open={squareDialogOpen} onOpenChange={setSquareDialogOpen}>
        <DialogContent className="max-w-md border-white/10 bg-[#0a0a0a] text-white">
          <DialogHeader>
            <DialogTitle>Square Integration Disabled</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <p className="text-sm text-white/60">
              The Square integration is currently disabled. This feature is temporarily unavailable due to maintenance and configuration updates.
            </p>
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <p className="text-sm text-amber-400">
                Reason: System maintenance - Square sync functionality is being reconfigured. Please check back later or contact the administrator for more information.
              </p>
            </div>
          </div>
          <button className={primary} onClick={() => setSquareDialogOpen(false)}>Close</button>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}

/** Stock as a draining fuel line. Full = three times the low mark. */
export function Gauge({ value, low }: { value: number; low: number }) {
  const lit = value <= 0 ? 0 : Math.min(12, Math.max(1, Math.round((value / Math.max(low * 3, 1)) * 12)));
  const color = value <= low ? "bg-red-400" : value <= low * 1.5 ? "bg-amber-400" : "bg-white/70";
  return (
    <span className="flex items-center gap-3">
      <span aria-hidden className="flex gap-0.5">
        {Array.from({ length: 12 }, (_, i) => <i key={i} className={`h-4 w-1 rounded-sm ${i < lit ? color : "bg-white/10"}`} />)}
      </span>
      <span className="tabular-nums text-white">{value}</span>
    </span>
  );
}

export type Stat<T> = { label: string; value: ReactNode; tone?: Tone; match?: (r: T) => boolean };
export type Row = { title: ReactNode; sub?: ReactNode; cells: [string, ReactNode][]; tone?: Tone; actions?: ReactNode };
export type Field = { key: string; label: string; type?: string; wide?: boolean; initial?: string };

export function ListPage<T extends { id: string }>({ title, noun, url, search, stats, row, fields, remove, actions, externalReload }: {
  title: string; noun: string; url: string;
  search: (r: T) => (string | undefined)[];
  stats: (rows: T[]) => Stat<T>[];
  row: (r: T) => Row;
  fields?: Field[];
  remove?: boolean;
  actions?: (reload: () => void) => ReactNode;
  externalReload?: number;
}) {
  const [rows, setRows] = useState<T[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [version, setVersion] = useState(0);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const base = url.split("?")[0];

  // Reload when externalReload changes
  useEffect(() => {
    if (externalReload !== undefined && externalReload !== version) {
      setVersion(externalReload);
    }
  }, [externalReload]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(url, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { setRows(d); setState("ready"); })
      .catch(() => { if (!ctrl.signal.aborted) setState("error"); });
    return () => ctrl.abort();
  }, [url, version]);

  const add = async () => {
    setSaving(true); setError("");
    const body = Object.fromEntries(fields!.map((f) => {
      const v = form[f.key] ?? f.initial ?? "";
      return [f.key, f.type === "number" ? Number(v) || 0 : v];
    }));
    const res = await fetch(base, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    setSaving(false);
    if (!res?.ok) return setError(`Couldn’t add the ${noun}. Check the fields and try again.`);
    setOpen(false); setForm({}); reload();
  };

  const del = async (id: string) => {
    if (!confirm(`Delete this ${noun}?`)) return;
    const res = await fetch(`${base}/${id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) reload(); else alert(`Couldn’t delete the ${noun}.`);
  };

  const summary = stats(rows);
  const match = summary.find((s) => s.label === active)?.match;
  const q = query.toLowerCase();
  const shown = rows.filter((r) => (!match || match(r)) && (!q || search(r).some((s) => s?.toLowerCase().includes(q))));

  return (
    <Shell title={title} action={<>{actions?.(reload)}{fields && <button className={primary} onClick={() => setOpen(true)}>Add {noun}</button>}</>}>
      {/* Summary numbers double as filters */}
      <div className="flex flex-wrap gap-x-12 gap-y-4 border-y border-white/10 py-5">
        {summary.map((s) => (
          <button key={s.label} aria-pressed={s.match ? active === s.label : active === s.label}
            onClick={() => setActive(active === s.label ? null : s.label)}
            className={`border-b-2 pb-2 text-left ${active === s.label ? "border-white" : "border-transparent"}`}>
            <span className={`block text-3xl font-light tabular-nums ${s.tone ? text[s.tone] : "text-white"}`}>{s.value}</span>
            <span className="text-sm text-white/40">{s.label}</span>
          </button>
        ))}
      </div>

      <input aria-label={`Search ${title}`} placeholder={`Search ${title.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} className={field} />

      {state !== "ready" ? (
        <p className="py-16 text-center text-white/40">
          {state === "loading" ? "Loading…" : <>Couldn’t load this list. <button className="text-white underline" onClick={() => { setState("loading"); reload(); }}>Try again</button></>}
        </p>
      ) : shown.length === 0 ? (
        <p className="py-16 text-center text-white/40">{rows.length ? "Nothing matches. Clear the search or filter." : `No ${title.toLowerCase()} yet.`}</p>
      ) : (
        <ul className="divide-y divide-white/10">
          {shown.map((item) => {
            const r = row(item);
            return (
              <li key={item.id} className="relative flex flex-col gap-3 py-4 pl-4 hover:bg-white/[0.03] md:flex-row md:items-center">
                <i aria-hidden className={`absolute inset-y-4 left-0 w-0.5 ${r.tone ? edge[r.tone] : "bg-white/10"}`} />
                <div className="min-w-0 md:flex-1">
                  <p className="truncate font-medium text-white">{r.title}</p>
                  <p className="truncate text-sm text-white/40">{r.sub}</p>
                </div>
                <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                  {r.cells.map(([k, v]) => (
                    <div key={k} className="md:w-32"><dt className="text-xs text-white/30">{k}</dt><dd className="text-white/80">{v}</dd></div>
                  ))}
                </dl>
                {(r.actions || remove) && (
                  <div className="flex gap-3 pr-2 text-sm">
                    {r.actions}
                    {remove && <button className="text-red-400 hover:text-red-300" onClick={() => del(item.id)}>Delete</button>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {fields && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#0a0a0a] text-white">
            <DialogHeader><DialogTitle>Add {noun}</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              {fields.map((f) => (
                <label key={f.key} className={`grid gap-1.5 text-sm text-white/60 ${f.wide ? "col-span-2" : ""}`}>
                  {f.label}
                  <input type={f.type ?? "text"} step="any" className={field} value={form[f.key] ?? f.initial ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                </label>
              ))}
            </div>
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            <button className={primary} disabled={saving} onClick={add}>{saving ? "Adding…" : `Add ${noun}`}</button>
          </DialogContent>
        </Dialog>
      )}
    </Shell>
  );
}