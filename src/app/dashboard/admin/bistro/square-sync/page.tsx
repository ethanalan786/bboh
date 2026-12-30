"use client";
import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Shell, field, primary, quiet } from "@/components/bistro/kit";

type Config = { isEnabled: boolean; locationId: string; environment: "SANDBOX" | "PRODUCTION"; lastSyncAt?: string; syncInterval: number };

export default function Page() {
  const [config, setConfig] = useState<Config>({ isEnabled: false, locationId: "", environment: "SANDBOX", syncInterval: 3600 });
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [note, setNote] = useState("");

  const load = () => fetch("/api/bistro/square-config")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d) => { setConfig(d); setLoaded(true); })
    .catch(() => setNote("Couldn’t load the settings. Refresh to try again."));
  useEffect(() => { load(); }, []);

  const post = async (url: string, done: string, body?: object) => {
    setBusy(true); setNote("");
    const res = await fetch(url, { method: "POST", ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) }).catch(() => null);
    if (res?.ok) await load();
    setNote(res?.ok ? done : "That didn’t work. Check your settings and try again.");
    setBusy(false);
  };

  return (
    <Shell title="Square">
      <p role="status" className="text-sm text-white/60">{note || (!loaded ? "Loading…" : `Last synced: ${config.lastSyncAt ? new Date(config.lastSyncAt).toLocaleString() : "never"}`)}</p>
      <div className="grid gap-12 lg:grid-cols-[1fr_18rem]">
        <div className="grid gap-4 text-sm text-white/60">
          <label className="flex items-center justify-between border-y border-white/10 py-4">
            <span className={config.isEnabled ? "text-emerald-400" : "text-amber-400"}>{config.isEnabled ? "Sync is on" : "Sync is off"}</span>
            <Switch checked={config.isEnabled} onCheckedChange={(v) => setConfig({ ...config, isEnabled: v })} />
          </label>
          <label className="grid gap-1.5">Access token
            <input type="password" className={field} value={token} onChange={(e) => setToken(e.target.value)} placeholder="Leave blank to keep the saved token" />
          </label>
          <label className="grid gap-1.5">Location ID
            <input className={field} value={config.locationId} onChange={(e) => setConfig({ ...config, locationId: e.target.value })} />
          </label>
          <label className="grid gap-1.5">Environment
            <select className={field} value={config.environment} onChange={(e) => setConfig({ ...config, environment: e.target.value as Config["environment"] })}>
              <option className="bg-[#0a0a0a]" value="SANDBOX">Sandbox (testing)</option>
              <option className="bg-[#0a0a0a]" value="PRODUCTION">Production (live)</option>
            </select>
          </label>
          <label className="grid gap-1.5">Sync every (seconds)
            <input type="number" className={field} value={config.syncInterval} onChange={(e) => setConfig({ ...config, syncInterval: parseInt(e.target.value) || 3600 })} />
          </label>
          <button className={primary} disabled={busy || !loaded} onClick={() => post("/api/bistro/square-config", "Settings saved.", { ...config, ...(token && { accessToken: token }) })}>Save settings</button>
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="text-lg text-white">Sync now</h2>
          {["products", "inventory"].map((k) => (
            <button key={k} className={quiet} disabled={busy || !config.isEnabled} onClick={() => post(`/api/bistro/square-sync/${k}`, `Synced ${k}.`)}>Sync {k}</button>
          ))}
        </div>
      </div>
    </Shell>
  );
}
