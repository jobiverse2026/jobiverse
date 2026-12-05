import Link from "next/link";
import { ArrowRight, BarChart3, BellRing, Bookmark, BrainCircuit, BriefcaseBusiness, CalendarDays, CircleDollarSign, FileText, Gift, MapPin, Search, Sparkles, Target, UserRound } from "lucide-react";
import { requireRole } from "@/lib/auth/authorization";
import { JobiVerseCard } from "@/components/candidate/jobiverse-card";
import { OpenToWorkToggle } from "@/components/candidate/OpenToWorkToggle";
import { CareerIntelligencePanel } from "@/components/candidate/CareerIntelligencePanel";
import { isPaidAIEnabled } from "@/lib/ai/launch";
import { NextBestAction } from "@/components/candidate/next-best-action";
import { ContextHelp } from "@/components/experience/guided-next-step";

export default async function CandidateDashboardPage({ searchParams }: { searchParams: Promise<{ visibility?: string }> }) {
  const { supabase, user, profile: userProfile } = await requireRole(["candidate"]);
  const params = await searchParams;
  const [profileResult, passportResult, itemsResult, applicationsResult, interviewsResult, offersResult, savedResult, resumeVersionsResult, jobAlertsResult] = await Promise.all([
    supabase.from("candidate_profiles").select("profile_completion, headline, phone, resume_path,current_location,total_experience,primary_skills,preferred_roles,preferred_locations,role_level,industry,functional_area,work_mode,employment_type,expected_salary_min,expected_salary_max,expected_ctc,notice_period,linkedin,portfolio_url,bio,open_to_work,job_search_status,interview_availability,deal_breakers,career_wallet_notes").eq("user_id", user.id).maybeSingle(),
    supabase.from("career_passports").select("headline,summary,visibility,public_slug,open_to_opportunities").eq("user_id", user.id).maybeSingle(),
    supabase.from("career_passport_items").select("id,verification_status").eq("user_id", user.id),
    supabase.from("candidate_applications").select("id", { count: "exact", head: true }).eq("candidate_user_id", user.id),
    supabase.from("candidate_applications").select("id", { count: "exact", head: true }).eq("candidate_user_id", user.id).eq("status", "Interview"),
    supabase.from("candidate_applications").select("id", { count: "exact", head: true }).eq("candidate_user_id", user.id).eq("status", "Offered"),
    supabase.from("candidate_saved_jobs").select("id", { count: "exact", head: true }).eq("candidate_user_id", user.id),
    supabase.from("candidate_resume_versions").select("id", { count: "exact", head: true }).eq("candidate_user_id", user.id),
    supabase.from("candidate_job_alert_preferences").select("id,is_active").eq("user_id", user.id).maybeSingle(),
  ]);
  const professional = profileResult.data;
  const isOpenToWork = Boolean(professional?.open_to_work);
  const aiEnabled = isPaidAIEnabled();
  const visibilityMessage = params.visibility === "open" ? "Open to work is active. Verified employers and recruiters can discover your profile." : params.visibility === "hidden" ? "Open to work is off. Your profile stays private unless you apply to a role." : null;
  const stats = [
    ["Applications", applicationsResult.count ?? 0, BriefcaseBusiness, "/candidates/applications"], ["Interviews", interviewsResult.count ?? 0, CalendarDays, "/candidates/applications"],
    ["Offers", offersResult.count ?? 0, Sparkles, "/candidates/applications"], ["Saved jobs", savedResult.count ?? 0, Bookmark, "/candidates/saved-jobs"],
  ] as const;
  const nextActions = [
    { title: "Complete your professional profile", description: "Add a headline, skills, preferred roles and location so JobiVerse can personalize opportunities.", href: "/candidates/profile", done: Boolean(professional?.headline && professional?.primary_skills && professional?.preferred_roles && professional?.current_location) },
    { title: "Upload your latest resume", description: "A current resume makes direct applications faster and improves hiring readiness.", href: "/candidates/resume", done: Boolean(professional?.resume_path) },
    { title: "Turn on job alerts", description: "Save role and location preferences to receive personalized opportunity digests.", href: "/candidates/job-alerts", done: Boolean(jobAlertsResult.data?.is_active) },
    { title: "Save your first relevant job", description: "Build a focused shortlist before applying.", href: "/candidates/jobs", done: (savedResult.count ?? 0) > 0 },
    { title: "Submit your first application", description: "Apply to a suitable role and track every hiring stage from JobiVerse.", href: "/candidates/jobs", done: (applicationsResult.count ?? 0) > 0 },
  ];
  return <main className="relative min-h-screen overflow-hidden bg-[#f5f5f3] px-5 pb-24 pt-36 sm:px-8"><div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,white,transparent_28%),radial-gradient(circle_at_88%_22%,rgba(99,102,241,.11),transparent_24%)]" /><div className="relative mx-auto max-w-7xl">
    <section className="rounded-[2.5rem] bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-700 p-8 text-white shadow-2xl sm:p-12"><p className="text-xs font-bold uppercase tracking-[.2em] text-zinc-400">Professional dashboard</p><h1 className="mt-4 text-4xl font-semibold tracking-[-.04em] sm:text-6xl">Welcome, {userProfile.full_name ?? "Professional"}.</h1><p className="mt-5 max-w-2xl text-zinc-300">{professional?.headline ?? "Complete your professional profile to unlock smarter career opportunities."}</p></section>
    <NextBestAction actions={nextActions} />
    <ContextHelp guideHref="/guides/candidate" text="Follow the complete path from profile setup and job search to applications, interviews and offers." />
    <section className="relative mt-6 overflow-hidden rounded-[2.5rem] border border-white bg-white p-6 shadow-xl sm:p-8 lg:grid lg:grid-cols-[1.05fr_.95fr] lg:gap-8">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(39,39,42,.16),transparent_65%)]" />
      <div className="relative">
        <span className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-4 py-2 text-xs font-bold uppercase tracking-[.18em] text-white">
          <Search size={14} /> Main career action
        </span>
        <h2 className="mt-6 max-w-3xl text-4xl font-semibold tracking-[-.05em] text-zinc-950 sm:text-5xl">
          Explore opportunities built around your JobiVerse Card.
        </h2>
        <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600">
          Discover active roles, save the right ones, apply with your talent profile and track every stage from one workspace.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/candidates/jobs" className="inline-flex items-center gap-2 rounded-2xl bg-zinc-950 px-6 py-4 font-semibold text-white transition hover:-translate-y-0.5">
            Explore Opportunities <ArrowRight size={17} />
          </Link>
          <Link href="/candidates/saved-jobs" className="inline-flex items-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-6 py-4 font-semibold text-zinc-800">
            Saved Jobs <Bookmark size={17} />
          </Link>
        </div>
      </div>
      <div className="relative mt-7 rounded-[2rem] bg-zinc-950 p-6 text-white lg:mt-0">
        <div className="flex items-start justify-between gap-4">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-zinc-950"><BriefcaseBusiness size={21} /></span>
          <span className="rounded-full bg-emerald-400/15 px-3 py-1 text-[10px] font-bold uppercase text-emerald-300">Active jobs</span>
        </div>
        <h3 className="mt-6 text-2xl font-semibold">Your opportunity cockpit</h3>
        <div className="mt-5 grid gap-3 text-sm text-zinc-300">
          <p className="flex items-center gap-3"><Target size={16} className="text-zinc-500" /> Match roles with your skills and preferences</p>
          <p className="flex items-center gap-3"><MapPin size={16} className="text-zinc-500" /> Filter by location, work mode and experience</p>
          <p className="flex items-center gap-3"><CalendarDays size={16} className="text-zinc-500" /> Track application health after applying</p>
        </div>
      </div>
    </section>
    <section className="mt-6 rounded-[2rem] border border-white bg-white/90 p-5 shadow-sm backdrop-blur md:flex md:items-center md:justify-between md:gap-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.18em] text-zinc-400">Talent visibility</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-[-.035em]">{isOpenToWork ? "Open to work is active" : "Open to work is off"}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
          Keep this on when you want verified employers and approved recruiters to discover your JobiVerse Card for relevant opportunities. Turn it off anytime to stay private except for roles you directly apply to.
        </p>
        {visibilityMessage && <p className="mt-3 text-sm font-semibold text-emerald-600">{visibilityMessage}</p>}
      </div>
      <OpenToWorkToggle initialOpen={isOpenToWork} />
    </section>
    <section className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">{stats.map(([label, value, Icon, href]) => <Link href={href} key={label} className="group rounded-3xl border border-white bg-white/90 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><Icon className="text-zinc-400" /><p className="mt-5 text-sm text-zinc-500">{label}</p><div className="mt-2 flex items-center justify-between"><p className="text-3xl font-bold">{value}</p><ArrowRight className="text-zinc-400 transition group-hover:translate-x-1" size={18}/></div></Link>)}</section>
    <CareerIntelligencePanel profile={professional} verifiedItems={(itemsResult.data ?? []).filter((item) => item.verification_status === "verified").length} applications={applicationsResult.count ?? 0} savedJobs={savedResult.count ?? 0} resumeVersions={resumeVersionsResult.count ?? 0} />
    <section className="mt-8 grid gap-5 lg:grid-cols-[1fr_.9fr]">
      <article className="rounded-[2rem] border border-white bg-white/90 p-7 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-zinc-400">Application journey</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-.035em]">Your career movement.</h2>
        <div className="mt-6 space-y-4">
          <TimelineItem done title="Profile created" text="Your JobiVerse account is active."/>
          <TimelineItem done={Boolean(professional?.resume_path)} title="CV uploaded" text={professional?.resume_path ? "Resume is ready for applications." : "Upload your latest resume to improve apply readiness."}/>
          <TimelineItem done={(applicationsResult.count ?? 0) > 0} title="First application" text={(applicationsResult.count ?? 0) > 0 ? `${applicationsResult.count} application(s) submitted.` : "Explore opportunities and apply when ready."}/>
          <TimelineItem done={(interviewsResult.count ?? 0) > 0} title="Interview movement" text={(interviewsResult.count ?? 0) > 0 ? `${interviewsResult.count} interview-stage application(s).` : "Interview progress will appear here."}/>
        </div>
      </article>
      <article className="rounded-[2rem] bg-zinc-950 p-7 text-white shadow-2xl">
        <Gift />
        <p className="mt-5 text-xs font-bold uppercase tracking-[.18em] text-zinc-500">Growth loop</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-.04em]">Refer genuine talent and grow with JobiVerse.</h2>
        <p className="mt-4 text-sm leading-6 text-zinc-400">Share relevant roles or invite professionals. Referral tracking helps JobiVerse build a trusted talent universe.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link href="/referrals" className="rounded-xl bg-white px-5 py-3 text-center text-sm font-semibold text-zinc-950">Open referrals</Link>
          <Link href="/candidates/job-alerts" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold"><BellRing size={15}/>Job alerts</Link>
        </div>
      </article>
    </section>
    <section className="mt-8"><JobiVerseCard person={userProfile} profile={professional} passport={passportResult.data} items={itemsResult.data} editable /></section>
    <section className="mt-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-zinc-400">Talent tools</p><h2 className="mt-2 text-3xl font-semibold tracking-[-.035em]">Manage your career workspace.</h2><div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3"><Action href="/candidates/profile" title="Professional Profile" description="Skills, experience and career preferences" icon={UserRound} /><Action href="/candidates/resume" title="Resume Studio & Services" description="Upload, replace and view your CV | Premium templates coming soon" icon={FileText} /><Action href="/candidates/resume-analysis" title={aiEnabled ? "AI Resume Analyzer" : "AI Resume Analyzer | Coming Soon"} description={aiEnabled ? "Run AI-powered ATS, keyword and impact analysis on your uploaded CV" : "ATS estimate and actionable CV intelligence will unlock when AI credits are active"} icon={BrainCircuit} badge={aiEnabled ? "AI live" : "AI soon"} /><Action href="/candidates/interview-prep" title="Interview Preparation" description="Free readiness checklist with a Career Plus answer notebook" icon={Sparkles} badge="Freemium" /><Action href="/candidates/jobs" title="Explore Opportunities" description="Discover published roles matching your goals" icon={BriefcaseBusiness} /><Action href="/candidates/card-analytics" title="JobiVerse Card Analytics" description="Track public views and visibility of your career card" icon={BarChart3} /><Action href="/candidates/job-alerts" title="Job Alerts" description="Save role, location and work-mode preferences" icon={BellRing} /><Action href="/candidates/saved-jobs" title="Saved Jobs" description="Review saved opportunities and continue applications" icon={Bookmark}/><Action href="/candidates/applications" title="Application Health" description="Track submitted applications, interviews and offers" icon={CalendarDays}/><Action href="/earn-with-jobiverse/dashboard" title="Earn with JobiVerse" description="Create offerings and track sales, earnings and payouts" icon={CircleDollarSign} /></div></section>
  </div></main>;
}

function Action({ href, title, description, icon: Icon, badge }: { href: string; title: string; description: string; icon: typeof UserRound; badge?: string }) {
  return <Link href={href} className="group rounded-3xl border border-white bg-white/90 p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><div className="flex items-start justify-between gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-zinc-950 text-white"><Icon size={21} /></span>{badge&&<span className="rounded-full bg-zinc-100 px-3 py-1 text-[10px] font-bold uppercase tracking-[.12em] text-zinc-600">{badge}</span>}</div><h2 className="mt-6 text-xl font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-zinc-500">{description}</p><span className="mt-6 flex items-center gap-2 text-sm font-semibold">Open <ArrowRight size={15} className="transition group-hover:translate-x-1" /></span></Link>;
}

function TimelineItem({done,title,text}:{done:boolean;title:string;text:string}) {
  return <div className="flex gap-4"><span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${done?"bg-emerald-500":"bg-zinc-300"}`}/><div><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-zinc-500">{text}</p></div></div>;
}
