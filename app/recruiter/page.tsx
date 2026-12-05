import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarCheck,
  CircleCheckBig,
  Clock3,
  TimerReset,
  UserRoundCheck,
  UsersRound,
  XCircle,
} from "lucide-react";
import { requireRole } from "@/lib/auth/authorization";
import { adminSupabase } from "@/lib/supabase/admin";
import { ContextHelp, GuidedNextStep } from "@/components/experience/guided-next-step";

function isMissingRequirementAssignmentsTable(error: any) {
  const message = String(error?.message ?? "").toLowerCase();
  return error?.code === "42P01"
    || error?.code === "PGRST205"
    || (message.includes("requirement_recruiter_assignments") && (message.includes("schema cache") || message.includes("does not exist") || message.includes("could not find")));
}

export const dynamic = "force-dynamic";

export default async function RecruiterDashboard() {
  const { supabase, user, profile } = await requireRole(["recruiter"]);
  const [{ data: assignmentRows, error: assignmentError }, { data: directRequirements }, { data: candidates }] = await Promise.all([
    adminSupabase
      .from("requirement_recruiter_assignments")
      .select("requirement_id")
      .eq("recruiter_id", user.id),
    supabase
      .from("requirements")
      .select("id,job_title,department,status,priority,created_at")
      .eq("assigned_recruiter", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("candidates")
      .select("id,full_name,primary_skills,status,requirement_id,created_at,updated_at")
      .eq("recruiter_id", user.id)
      .order("created_at", { ascending: false }),
  ]);
  if (assignmentError && !isMissingRequirementAssignmentsTable(assignmentError)) throw new Error(assignmentError.message);
  const assignedIds = assignmentError ? [] : [...new Set((assignmentRows ?? []).map((item: any) => item.requirement_id).filter(Boolean))];
  const directIds = new Set((directRequirements ?? []).map((item: any) => item.id));
  const extraIds = assignedIds.filter((id) => !directIds.has(id));
  const { data: extraRequirements } = extraIds.length
    ? await adminSupabase.from("requirements").select("id,job_title,department,status,priority,created_at").in("id", extraIds)
    : { data: [] };
  const requirements = [...(directRequirements ?? []), ...(extraRequirements ?? [])].sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const candidateIds = (candidates ?? []).map((item) => item.id);
  const [{ data: interviews }, { data: placements }] = candidateIds.length
    ? await Promise.all([
        supabase.from("interviews").select("id,candidate_id,status,interview_date").in("candidate_id", candidateIds),
        supabase.from("placements").select("id,candidate_id,status").in("candidate_id", candidateIds),
      ])
    : [{ data: [] }, { data: [] }];

  const rows = candidates ?? [];
  const metrics = [
    ["Assigned roles", requirements?.length ?? 0, "Your active workload", BriefcaseBusiness, "/recruiter/requirements"],
    ["Candidates", rows.length, "Profiles managed by you", UsersRound, "/recruiter/candidates"],
    ["Live interviews", (interviews ?? []).filter((item) => ["scheduled", "rescheduled"].includes(normalize(item.status))).length, "Scheduled or rescheduled", CalendarCheck, "/recruiter/candidates?stage=interview"],
    ["Active offers", (placements ?? []).filter((item) => ["offered", "accepted"].includes(normalize(item.status))).length, "Offer stage", CircleCheckBig, "/recruiter/candidates?stage=offered"],
    ["Joined", (placements ?? []).filter((item) => ["joined", "completed"].includes(normalize(item.status))).length, "Successful placements", UserRoundCheck, "/recruiter/candidates?stage=joined"],
    ["Pending action", rows.filter((item) => ["submitted", "screening", "client submitted"].includes(normalize(item.status))).length, "Needs pipeline movement", Clock3, "/recruiter/candidates"],
  ] as const;
  const requirementTitles = new Map((requirements ?? []).map((item) => [item.id, item.job_title]));
  const stages = ["Submitted", "Screening", "Client Submitted", "Interview", "Selected", "Offered", "Joined", "Rejected"];
  const now = Date.now();
  const followUpDue = rows
    .filter((item) => ["submitted", "screening", "client submitted", "interview"].includes(normalize(item.status)))
    .map((item) => ({
      ...item,
      idleDays: Math.floor((now - new Date(item.updated_at ?? item.created_at).getTime()) / 86400000),
    }))
    .filter((item) => item.idleDays >= 2)
    .sort((a, b) => b.idleDays - a.idleDays)
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-700 p-9 text-white sm:p-11">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />
        <p className="text-xs font-bold uppercase tracking-[.22em] text-zinc-500">Recruiter command center</p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Welcome, {profile.full_name ?? "Recruiter"}.</h1>
        <p className="mt-4 max-w-2xl text-zinc-400">Move assigned roles from sourcing to successful joining with a clear, real-time pipeline.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/recruiter/requirements" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-zinc-950">
            Open requirements <ArrowRight size={15} />
          </Link>
          <Link href="/recruiter/candidates" className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-bold">
            Candidate pipeline
          </Link>
        </div>
      </section>

      <GuidedNextStep steps={[
        { title: "Open your assigned requirement", description: "Read the role, must-have skills and employer expectations before sourcing.", href: "/recruiter/requirements", done: requirements.length > 0 },
        { title: "Add your first relevant candidate", description: "Submit a consented profile against the correct requirement so the employer can review it.", href: "/recruiter/requirements", done: rows.length > 0 },
        { title: "Keep the candidate pipeline updated", description: "Update stages and feedback within 48 hours so employers always see accurate progress.", href: "/recruiter/candidates", done: rows.length > 0 && followUpDue.length === 0 },
      ]}/>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {metrics.map(([label, value, detail, Icon, href]) => (
          <Link key={label} href={href} className="group rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-zinc-950 text-white">
              <Icon size={19} />
            </span>
            <p className="mt-5 text-sm text-zinc-500">{label}</p>
            <p className="mt-2 text-3xl font-bold">{value}</p>
            <p className="mt-2 flex items-center gap-2 text-xs text-zinc-400">
              {detail}
              <ArrowRight size={13} className="transition group-hover:translate-x-1" />
            </p>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <section className="rounded-[2rem] border border-zinc-200 bg-white p-7">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Recent candidates</h2>
            <Link href="/recruiter/candidates" className="text-sm font-semibold text-zinc-600">View all</Link>
          </div>
          <div className="mt-6 space-y-3">
            {rows.slice(0, 6).length ? rows.slice(0, 6).map((candidate) => (
              <Link key={candidate.id} href={`/recruiter/candidates/${candidate.id}`} className="flex items-center justify-between gap-4 rounded-2xl bg-zinc-50 p-4 transition hover:bg-zinc-100">
                <div className="min-w-0">
                  <p className="truncate font-bold">{candidate.full_name}</p>
                  <p className="mt-1 truncate text-xs text-zinc-500">{requirementTitles.get(candidate.requirement_id) ?? "Assigned requirement"} | {candidate.primary_skills ?? "Skills pending"}</p>
                </div>
                <Stage status={candidate.status} />
              </Link>
            )) : <Empty text="No candidates added yet." />}
          </div>
        </section>

        <section className="rounded-[2rem] border border-zinc-200 bg-white p-7">
          <h2 className="text-2xl font-bold">Pipeline health</h2>
          <div className="mt-6 space-y-4">
            {stages.map((stage) => {
              const value = rows.filter((item) => normalize(item.status) === normalize(stage)).length;
              const max = Math.max(1, ...stages.map((name) => rows.filter((item) => normalize(item.status) === normalize(name)).length));
              return (
                <div key={stage}>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">{stage}</span>
                    <span>{value}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100">
                    <div className={`h-full rounded-full ${stage === "Rejected" ? "bg-red-500" : "bg-zinc-950"}`} style={{ width: `${value / max * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="rounded-[2rem] border border-zinc-200 bg-white p-7">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Assigned requirements</h2>
          <Link href="/recruiter/requirements" className="text-sm font-semibold text-zinc-600">View all</Link>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {requirements?.slice(0, 6).map((requirement) => (
            <Link key={requirement.id} href={`/recruiter/requirements/${requirement.id}`} className="rounded-2xl bg-zinc-50 p-5 transition hover:bg-zinc-100">
              <div className="flex justify-between gap-3">
                <p className="font-bold">{requirement.job_title}</p>
                <span className="text-[10px] font-bold uppercase text-zinc-400">{requirement.priority ?? "Normal"}</span>
              </div>
              <p className="mt-2 text-xs text-zinc-500">{requirement.department ?? "General"}</p>
              <p className="mt-4 text-xs font-semibold capitalize text-zinc-700">{String(requirement.status).replaceAll("_", " ")}</p>
            </Link>
          ))}
          {!requirements?.length && <Empty text="No roles assigned yet." />}
        </div>
      </section>

      <section className="rounded-[2rem] border border-amber-200 bg-amber-50 p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-amber-700"><TimerReset size={15} /> Follow-up SLA</p>
            <h2 className="mt-2 text-2xl font-bold text-amber-950">Profiles needing movement.</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-amber-900">JobiVerse recommends updating candidate stage or adding interview feedback within 48 hours, so employers do not see silent pipelines.</p>
          </div>
          <Link href="/recruiter/reports" className="rounded-xl bg-amber-900 px-5 py-3 text-sm font-bold text-white">Open report</Link>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {followUpDue.length ? followUpDue.map((candidate) => (
            <Link key={candidate.id} href={`/recruiter/candidates/${candidate.id}`} className="rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">{candidate.idleDays} days without update</p>
              <h3 className="mt-2 font-bold text-zinc-950">{candidate.full_name}</h3>
              <p className="mt-1 text-xs text-zinc-500">{requirementTitles.get(candidate.requirement_id) ?? "Assigned requirement"}</p>
              <p className="mt-3 text-xs font-semibold capitalize text-zinc-700">{candidate.status}</p>
            </Link>
          )) : <p className="rounded-2xl border border-dashed border-amber-200 bg-white/70 p-8 text-center text-sm text-amber-800 md:col-span-2 xl:col-span-3">All active candidates are inside SLA. Nice clean pipeline.</p>}
        </div>
      </section>
      <ContextHelp guideHref="/guides/recruiter" text="Follow the complete flow from an assigned role to candidate joining." />
    </div>
  );
}

function normalize(value: string | null) {
  return String(value ?? "").trim().toLowerCase().replaceAll("_", " ");
}

function Stage({ status }: { status: string }) {
  const rejected = normalize(status) === "rejected";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold uppercase ${rejected ? "bg-red-100 text-red-700" : "bg-zinc-200 text-zinc-700"}`}>
      {rejected && <XCircle size={11} />} {status}
    </span>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-zinc-200 p-8 text-center text-sm text-zinc-500">{text}</p>;
}
