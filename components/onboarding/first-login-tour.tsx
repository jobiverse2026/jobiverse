"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";

type Tour = { title: string; intro: string; guide: string; steps: Array<{ title: string; text: string }> };

const tours: Record<string, Tour> = {
  "/candidates/dashboard": { title: "Your professional dashboard", intro: "Everything needed to move from profile setup to a successful application.", guide: "/guides/candidate", steps: [{ title: "Build your profile", text: "Add skills, preferences and your latest resume." }, { title: "Find suitable roles", text: "Save or apply only when the role matches your goals." }, { title: "Track progress", text: "Applications, interviews and offers stay in one place." }] },
  "/employers/dashboard": { title: "Your hiring workspace", intro: "Create a requirement and manage every candidate through joining.", guide: "/guides/employer", steps: [{ title: "Complete company details", text: "Help candidates understand who is hiring." }, { title: "Create a requirement", text: "Define the role, skills and hiring process." }, { title: "Manage the pipeline", text: "Review applicants, interviews and offers." }] },
  "/recruiter": { title: "Your recruiter workspace", intro: "Work only on employer-assigned roles and keep every profile moving.", guide: "/guides/recruiter", steps: [{ title: "Open assigned roles", text: "Read the full requirement before sourcing." }, { title: "Submit with consent", text: "Add relevant candidates to the correct role." }, { title: "Update within 48 hours", text: "Keep employers informed at every stage." }] },
  "/earn-with-jobiverse/dashboard": { title: "Your creator workspace", intro: "Publish services, manage customer work and track earnings.", guide: "/guides/creator", steps: [{ title: "Create a clear service", text: "Set the outcome, price and delivery time." }, { title: "Manage orders", text: "Keep messages, delivery and revisions together." }, { title: "Track earnings", text: "Review completed work and payout status." }] },
};

export function FirstLoginTour() {
  const pathname = usePathname();
  const tour = useMemo(() => tours[pathname], [pathname]);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!tour) return;
    const key = `jobiverse:tour:${pathname}:v1`;
    if (window.localStorage.getItem(key) !== "complete") queueMicrotask(() => setOpen(true));
  }, [pathname, tour]);

  if (!tour || !open) return null;
  const finish = () => { window.localStorage.setItem(`jobiverse:tour:${pathname}:v1`, "complete"); setOpen(false); };
  const current = tour.steps[step];
  return <div className="fixed inset-0 z-[10001] grid place-items-end bg-black/45 p-4 backdrop-blur-sm sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="first-login-tour-title"><section className="w-full max-w-lg rounded-[2rem] bg-white p-6 shadow-2xl sm:p-8"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-violet-700">Quick tour · {step + 1}/{tour.steps.length}</p><h2 id="first-login-tour-title" className="mt-2 text-2xl font-bold">{step === 0 ? tour.title : current.title}</h2></div><button type="button" onClick={finish} aria-label="Skip tour" className="grid h-11 w-11 place-items-center rounded-xl bg-zinc-100"><X size={18}/></button></div><p className="mt-4 leading-7 text-zinc-600">{step === 0 ? tour.intro : current.text}</p><div className="mt-6 grid grid-cols-3 gap-2" aria-label="Tour progress">{tour.steps.map((item,index)=><span key={item.title} className={`h-2 rounded-full ${index <= step ? "bg-violet-700" : "bg-zinc-200"}`}/>)}</div><div className="mt-7 flex flex-wrap items-center justify-between gap-3"><Link href={tour.guide} onClick={finish} className="text-sm font-bold text-violet-800">Read full guide</Link>{step < tour.steps.length - 1 ? <button type="button" onClick={()=>setStep(value=>value+1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-zinc-950 px-5 py-3 text-sm font-bold text-white">Next <ArrowRight size={15}/></button> : <button type="button" onClick={finish} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white">Start working <Check size={15}/></button>}</div></section></div>;
}
