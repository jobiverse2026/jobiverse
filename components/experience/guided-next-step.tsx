import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass } from "lucide-react";

export type GuidedStep = { title: string; description: string; href: string; done?: boolean };

export function GuidedNextStep({ eyebrow = "Recommended next step", steps }: { eyebrow?: string; steps: GuidedStep[] }) {
  const next = steps.find((step) => !step.done);
  const completed = steps.filter((step) => step.done).length;
  if (!next) return <section className="mt-6 flex gap-4 rounded-[2rem] border border-emerald-200 bg-emerald-50 p-6" aria-label="Setup complete"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white"><CheckCircle2 size={20}/></span><div><p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-700">Setup complete</p><h2 className="mt-1 text-xl font-bold text-emerald-950">Your workspace is ready.</h2><p className="mt-1 text-sm text-emerald-800">Use the dashboard shortcuts below to keep your work moving.</p></div></section>;
  return <section className="mt-6 rounded-[2rem] border border-violet-200 bg-violet-50 p-6 shadow-sm" aria-label={eyebrow}><div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet-950 text-white"><Compass size={20}/></span><div><p className="text-xs font-bold uppercase tracking-[.16em] text-violet-700">{eyebrow} · {completed}/{steps.length} complete</p><h2 className="mt-1 text-xl font-bold text-zinc-950">{next.title}</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-600">{next.description}</p></div></div><Link href={next.href} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-950 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Continue <ArrowRight size={15}/></Link></div></section>;
}

export function ContextHelp({ guideHref, text }: { guideHref: string; text: string }) {
  return <aside className="mt-6 flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5 text-sm sm:flex-row sm:items-center sm:justify-between"><p className="leading-6 text-zinc-600"><strong className="text-zinc-950">Need help?</strong> {text}</p><Link href={guideHref} className="inline-flex min-h-11 shrink-0 items-center gap-2 font-bold text-violet-800">Open step-by-step guide <ArrowRight size={14}/></Link></aside>;
}
