import Link from "next/link";
import { ArrowLeft, ShieldCheck, UserPlus, UsersRound } from "lucide-react";

import { requireRole } from "@/lib/auth/authorization";
import { adminSupabase } from "@/lib/supabase/admin";
import { getEmployerCompanyAccess } from "@/lib/employer-team/access";
import { TeamInviteForm } from "@/components/employer/team/TeamInviteForm";
import { cancelEmployerRecruiterInvite, removeEmployerTeamMemberAccess, updateEmployerTeamMemberStatus, updateInvitedEmployerRecruiterSeatLimit } from "./actions";

type TeamRole = "employer" | "recruiter";

export const dynamic = "force-dynamic";

export default async function EmployerTeamPage({
  searchParams,
}: {
  searchParams: Promise<{ invited?: string; invited_count?: string; already_access?: string; role?: string; cancelled?: string; member?: string; removed?: string }>;
}) {
  const { user } = await requireRole(["employer"]);
  const params = await searchParams;
  let access = null as Awaited<ReturnType<typeof getEmployerCompanyAccess>> | null;
  try {
    access = await getEmployerCompanyAccess(user.id);
  } catch {
    access = null;
  }
  const company = access?.company ?? null;
  const isMasterEmployer = access?.isMasterEmployer ?? false;

  const [{ data: members }, { data: invites }] = company
    ? await Promise.all([
        adminSupabase
          .from("employer_team_members")
          .select("id,email,status,role,user_id,employer_id,recruiter_seat_limit,created_at")
          .eq("company_id", company.id)
          .order("created_at", { ascending: false }),
        adminSupabase
          .from("employer_team_invitations")
          .select("id,invited_email,status,role,employer_id,expires_at,created_at")
          .eq("company_id", company.id)
          .order("created_at", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }];

  const scopedMembers = isMasterEmployer
    ? (members ?? [])
    : (members ?? []).filter((member: any) => member.role === "recruiter" && member.employer_id === user.id);
  const scopedInvites = isMasterEmployer
    ? (invites ?? [])
    : (invites ?? []).filter((invite: any) => invite.role === "recruiter" && invite.employer_id === user.id);

  const memberUserIds = [...new Set(scopedMembers.map((member: any) => member.user_id).filter(Boolean))];
  const { data: memberUsers } = memberUserIds.length
    ? await adminSupabase.from("users").select("id,full_name,email,avatar_url").in("id", memberUserIds)
    : { data: [] };
  const memberUserMap = new Map((memberUsers ?? []).map((person: any) => [person.id, person]));

  const recruiterAllowanceUsed = isMasterEmployer
    ? scopedMembers
        .filter((member: any) => member.role === "employer" && member.status === "active")
        .reduce((total: number, member: any) => total + Number(member.recruiter_seat_limit ?? 0), 0)
    : 0;
  const recruiterDirectUsage = seatUsage(scopedMembers, scopedInvites, "recruiter");
  const usage = {
    employer: seatUsage(scopedMembers, scopedInvites, "employer"),
    recruiter: { ...recruiterDirectUsage, allocated: recruiterAllowanceUsed, used: recruiterDirectUsage.used + recruiterAllowanceUsed },
  };
  const limits = {
    employer: isMasterEmployer ? company?.employer_seat_limit ?? 0 : 0,
    recruiter: isMasterEmployer ? company?.recruiter_seat_limit ?? 0 : company?.recruiter_seat_allowance ?? 0,
  };
  const left = {
    employer: Math.max(0, limits.employer - usage.employer.used),
    recruiter: Math.max(0, limits.recruiter - usage.recruiter.used),
  };

  const invitedRole = params.role === "employer" ? "Sub-employer" : "Recruiter";
  const successMessage = params.invited
    ? `${invitedRole} invitation created for ${params.invited}.`
    : params.invited_count
      ? `${params.invited_count} new ${invitedRole.toLowerCase()} access ${params.invited_count === "1" ? "entry" : "entries"} created successfully${Number(params.already_access ?? 0) > 0 ? `; ${params.already_access} already had pending access` : ""}.`
    : params.already_access
      ? `${params.already_access} ${invitedRole.toLowerCase()} ${params.already_access === "1" ? "email already has" : "emails already have"} pending access.`
    : params.cancelled
      ? "Invitation cancelled successfully."
      : params.member === "restored"
        ? "Team member access restored successfully."
        : params.member === "suspended"
          ? "Team member suspended successfully. One seat is now available again."
            : params.removed
            ? "Team member access removed successfully. One seat is now available again."
            : (params as any).allowance
              ? "Recruiter seat allowance updated successfully."
            : null;

  return (
    <main className="min-h-screen bg-[#f5f5f3] px-5 pb-24 pt-36 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <Link href="/employers/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-600">
          <ArrowLeft size={16} />
          Employer dashboard
        </Link>

        <section className="mt-7 overflow-hidden rounded-[2.75rem] bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-700 p-8 text-white shadow-2xl sm:p-12">
          <UserPlus />
          <p className="mt-5 text-xs font-bold uppercase tracking-[.2em] text-zinc-400">Organisation access</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-.045em] sm:text-6xl">Give your organisation team the right level of access.</h1>
          <p className="mt-4 max-w-3xl text-zinc-300">
            Add sub-employers as trusted organisation users. Recruiter desk access remains available separately when your team uses the Hiring Workspace.
          </p>
        </section>

        {!company ? (
          <section className="mt-7 rounded-[2rem] border border-dashed bg-white p-14 text-center">
            <h2 className="text-2xl font-semibold">Create company profile first</h2>
            <Link href="/employers/company" className="mt-5 inline-flex rounded-xl bg-zinc-950 px-5 py-3 font-semibold text-white">
              Open company profile
            </Link>
          </section>
        ) : (
          <>
            {successMessage && (
              <p className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
                {successMessage} The user can now sign up or log in with the exact same email. No invitation email is required.
              </p>
            )}

            <section className="mt-7">
              <SeatExplainer />
              <SeatOverview
                employer={{ limit: limits.employer, active: usage.employer.active, pending: usage.employer.pending, left: left.employer }}
                recruiter={{ limit: limits.recruiter, active: usage.recruiter.active, pending: usage.recruiter.pending, allocated: usage.recruiter.allocated, left: left.recruiter }}
              />
            </section>

            <section className="mt-7 grid gap-7 lg:grid-cols-[.9fr_1.1fr]">
              <TeamInviteForm employerSeatsLeft={left.employer} recruiterSeatsLeft={left.recruiter} canInviteEmployers={isMasterEmployer} />

              <section className="rounded-[2rem] border bg-white p-7 shadow-sm">
                <div className="flex items-center gap-3">
                  <UsersRound />
                  <div>
                    <h2 className="text-2xl font-semibold">Seat management</h2>
                    <p className="text-sm text-zinc-500">Suspend, restore or remove access for {company.company_name}.</p>
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  {scopedMembers.length ? (
                    scopedMembers.map((member: any) => {
                      const person = memberUserMap.get(member.user_id);
                      const active = member.status === "active";
                      const role = member.role === "employer" ? "Employer" : "Recruiter";
                      return (
                        <article key={member.id} className="rounded-2xl bg-zinc-50 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold">{person?.full_name || member.email}</p>
                                <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase text-zinc-600">{role}</span>
                                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${active ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                                  {active ? "Assigned" : "Suspended"}
                                </span>
                              </div>
                                <p className="mt-1 text-xs text-zinc-500">{member.email} | {active ? "Using 1 seat" : "Seat released"}</p>
                                {isMasterEmployer && member.role === "employer" && (
                                  <p className="mt-1 text-xs font-semibold text-zinc-700">Recruiter allowance: {member.recruiter_seat_limit ?? 0} seats</p>
                                )}
                              </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {isMasterEmployer && member.role === "employer" && (
                                <form action={updateInvitedEmployerRecruiterSeatLimit} className="flex items-center gap-2 rounded-xl bg-white p-1">
                                  <input type="hidden" name="memberId" value={member.id} />
                                  <input
                                    name="recruiterSeatLimit"
                                    type="number"
                                    min="0"
                                    max={Math.max(0, left.recruiter + Number(member.recruiter_seat_limit ?? 0))}
                                    defaultValue={member.recruiter_seat_limit ?? 0}
                                    className="h-9 w-20 rounded-lg border border-zinc-200 px-2 text-xs font-semibold"
                                    aria-label="Recruiter seat allowance"
                                  />
                                  <button className="cursor-pointer rounded-lg bg-zinc-950 px-3 py-2 text-xs font-semibold text-white">Save seats</button>
                                </form>
                              )}
                              <form action={updateEmployerTeamMemberStatus}>
                                <input type="hidden" name="memberId" value={member.id} />
                                <button
                                  name="status"
                                  value={active ? "disabled" : "active"}
                                  className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition ${active ? "bg-amber-50 text-amber-700 hover:bg-amber-100" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}
                                >
                                  {active ? "Suspend" : "Restore"}
                                </button>
                              </form>
                              <form action={removeEmployerTeamMemberAccess}>
                                <input type="hidden" name="memberId" value={member.id} />
                                <button className="cursor-pointer rounded-xl bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100">
                                  Remove access
                                </button>
                              </form>
                            </div>
                          </div>
                        </article>
                      );
                    })
                  ) : (
                    <Empty text="No invited company team members yet." />
                  )}
                </div>
              </section>
            </section>

            <section className="mt-7 rounded-[2rem] border bg-white p-7 shadow-sm">
              <div className="flex items-center gap-3">
                <ShieldCheck />
                <div>
                  <h2 className="text-2xl font-semibold">Invitations</h2>
                  <p className="text-sm text-zinc-500">Pending, accepted and cancelled invite history.</p>
                </div>
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {scopedInvites.length ? (
                  scopedInvites.map((invite: any) => (
                    <article key={invite.id} className="rounded-2xl border border-zinc-200 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{invite.invited_email}</p>
                          <p className="mt-1 text-xs text-zinc-500">
                            {invite.role === "employer" ? "Sub-employer access" : "Recruiter access"} | Expires {new Date(invite.expires_at).toLocaleDateString("en-IN")}
                          </p>
                        </div>
                        <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold capitalize">{invite.status}</span>
                      </div>
                      {invite.status === "pending" && (
                        <form action={cancelEmployerRecruiterInvite} className="mt-4">
                          <input type="hidden" name="inviteId" value={invite.id} />
                          <button className="cursor-pointer rounded-xl bg-red-50 px-4 py-2 text-xs font-semibold text-red-700">
                            Cancel invite
                          </button>
                        </form>
                      )}
                    </article>
                  ))
                ) : (
                  <Empty text="No invitations yet." />
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function seatUsage(members: any[], invites: any[], role: TeamRole) {
  const active = members.filter((item) => item.role === role && item.status === "active").length;
  const pending = invites.filter((item) => item.role === role && item.status === "pending" && new Date(item.expires_at).getTime() > Date.now()).length;
  return { active, pending, used: active + pending };
}

function SeatOverview({ employer, recruiter }: { employer: { limit: number; active: number; pending: number; left: number }; recruiter: { limit: number; active: number; pending: number; allocated?: number; left: number } }) {
  const total = {
    limit: employer.limit + recruiter.limit,
    active: employer.active + recruiter.active + (recruiter.allocated ?? 0),
    pending: employer.pending + recruiter.pending,
    left: employer.left + recruiter.left,
  };
  return (
    <article className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-zinc-950 text-white"><UsersRound size={20} /></span>
            <div>
              <h2 className="text-xl font-bold">Company seat usage</h2>
              <p className="mt-1 text-sm leading-6 text-zinc-500">Employer and recruiter portal access from one live seat pool overview.</p>
            </div>
          </div>
        </div>
        <span className="rounded-full bg-zinc-950 px-4 py-2 text-sm font-bold text-white">{total.left} seats left</span>
      </div>
      <div className="mt-5 grid grid-cols-4 gap-2 text-center">
        <Small label="Total limit" value={String(total.limit)} />
        <Small label="Used" value={String(total.active)} />
        <Small label="Pending" value={String(total.pending)} />
        <Small label="Left" value={String(total.left)} />
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <SeatBreakdown title="Sub-employer seats" data={employer} />
        <SeatBreakdown title="Recruiter seats" data={recruiter} />
      </div>
    </article>
  );
}

function SeatBreakdown({ title, data }: { title: string; data: { limit: number; active: number; pending: number; allocated?: number; left: number } }) {
  return (
    <div className="rounded-2xl bg-zinc-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">{title}</p>
        <p className="text-xs font-semibold text-zinc-500">{data.left} left of {data.limit}</p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Small label="Limit" value={String(data.limit)} />
        <Small label="Active" value={String(data.active)} />
        <Small label="Pending" value={String(data.pending)} />
        {typeof data.allocated === "number" && <Small label="Allocated" value={String(data.allocated)} />}
      </div>
    </div>
  );
}

function Small({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-white p-3"><p className="text-[10px] font-bold uppercase text-zinc-400">{label}</p><p className="mt-1 text-sm font-semibold">{value}</p></div>;
}

function SeatExplainer() {
  return <aside className="mb-4 rounded-3xl border border-violet-200 bg-violet-50 p-6"><p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">Seats, explained simply</p><div className="mt-4 grid gap-4 md:grid-cols-3"><div><h2 className="font-bold text-zinc-950">1 seat = 1 person</h2><p className="mt-1 text-sm leading-6 text-zinc-600">A seat gives one named team member access to the company workspace.</p></div><div><h2 className="font-bold text-zinc-950">Sub-employer seat</h2><p className="mt-1 text-sm leading-6 text-zinc-600">For your own HR or hiring manager who manages company hiring.</p></div><div><h2 className="font-bold text-zinc-950">Recruiter seat</h2><p className="mt-1 text-sm leading-6 text-zinc-600">For an authorised recruiter who works only on roles assigned by an employer.</p></div></div><p className="mt-4 rounded-2xl bg-white p-4 text-sm leading-6 text-zinc-600"><strong className="text-zinc-950">How access works:</strong> JobiVerse Admin gives the master employer access. The master employer can add sub-employers. Employers can then assign recruiter access. Suspended or removed members stop using a seat.</p></aside>;
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-zinc-200 p-8 text-center text-sm text-zinc-500">{text}</p>;
}
