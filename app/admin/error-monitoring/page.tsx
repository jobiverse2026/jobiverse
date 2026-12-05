import { AlertTriangle, Bug, CheckCircle2, Route } from "lucide-react";

import { requireRole } from "@/lib/auth/authorization";
import { adminSupabase } from "@/lib/supabase/admin";

type ErrorEvent = {
  id: string;
  event_type: string;
  message: string;
  path: string;
  source: string | null;
  line_number: number | null;
  created_at: string;
};

export default async function AdminErrorMonitoringPage() {
  await requireRole(["admin"]);

  const { data, error } = await adminSupabase
    .from("client_error_events")
    .select("id,event_type,message,path,source,line_number,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = (data ?? []) as ErrorEvent[];
  const uniquePaths = new Set(rows.map((item) => item.path)).size;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2.5rem] bg-zinc-950 p-9 text-white">
        <Bug />
        <p className="mt-5 text-xs font-bold uppercase tracking-[.18em] text-zinc-500">Website reliability</p>
        <h1 className="mt-3 text-4xl font-bold">Error Monitoring</h1>
        <p className="mt-3 max-w-2xl text-zinc-400">See the latest browser errors reported by visitors.</p>
      </section>

      {error ? (
        <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 shrink-0" /><div><p className="font-bold">Monitoring setup is pending</p><p className="mt-1 text-sm">Apply the client error monitoring database migration, then reload this page.</p></div></div>
        </section>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            <Metric label="Latest errors" value={rows.length} icon={<Bug size={20} />} />
            <Metric label="Affected pages" value={uniquePaths} icon={<Route size={20} />} />
            <Metric label="Status" value={rows.length ? "Needs review" : "Healthy"} icon={rows.length ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />} />
          </section>
          <section className="rounded-3xl border border-zinc-200 bg-white p-7">
            <h2 className="text-2xl font-bold">Latest browser errors</h2>
            <p className="mt-1 text-sm text-zinc-500">Newest 100 recorded events.</p>
            <div className="mt-6 space-y-3">
              {rows.length ? rows.map((item) => (
                <article key={item.id} className="rounded-2xl border border-zinc-100 bg-zinc-50 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3"><p className="max-w-3xl break-words font-bold text-red-700">{item.message}</p><time className="text-xs text-zinc-500">{new Date(item.created_at).toLocaleString("en-IN")}</time></div>
                  <p className="mt-2 break-all text-sm text-zinc-600">{item.path}</p>
                  <p className="mt-2 text-xs text-zinc-400">{item.event_type}{item.source ? ` · ${item.source}${item.line_number ? `:${item.line_number}` : ""}` : ""}</p>
                </article>
              )) : <p className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center text-zinc-500">No browser errors have been reported.</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Metric({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
  return <article className="rounded-3xl border border-zinc-200 bg-white p-6"><div className="text-zinc-400">{icon}</div><p className="mt-5 text-sm text-zinc-500">{label}</p><p className="mt-2 text-3xl font-bold">{value}</p></article>;
}
