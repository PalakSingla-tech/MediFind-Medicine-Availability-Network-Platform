import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  Check,
  Clock3,
  MapPin,
  Network,
  Pill,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";

const pharmacySteps = [
  {
    number: "01",
    title: "Connect your catalogue",
    copy: "Share the medicines and doses you keep in stock. Your team stays in control of every update.",
    icon: Network,
  },
  {
    number: "02",
    title: "Be easier to find",
    copy: "When someone nearby is searching, your pharmacy becomes a clear, trusted option in their next step.",
    icon: MapPin,
  },
  {
    number: "03",
    title: "Build local trust",
    copy: "Turn a useful answer today into a relationship your community can count on tomorrow.",
    icon: UsersRound,
  },
];

const pharmacyBenefits = [
  "Reach nearby customers who need what you have",
  "Keep availability updates simple for your team",
  "See which medicines your community is looking for",
  "Stay in control of your pharmacy profile",
];

export default function ForPharmacies() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-cream text-ink">
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden px-5 pb-20 pt-12 sm:px-8 sm:pt-16 lg:px-10 lg:pb-28 lg:pt-20">
          <div className="absolute -left-40 top-20 -z-10 h-[480px] w-[480px] rounded-full bg-brand/10 blur-3xl" />
          <div className="absolute -right-24 top-0 -z-10 h-[440px] w-[440px] rounded-full bg-lime/20 blur-3xl" />
          <div className="mx-auto grid max-w-[1240px] items-center gap-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
            <div className="max-w-[600px]">
              <p className="mb-6 font-mono text-[11px] font-medium uppercase tracking-[0.17em] text-brand">For pharmacies</p>
              <h1 className="font-display text-[clamp(3.3rem,6vw,6.2rem)] font-extrabold leading-[0.92] tracking-[-0.085em]">Your inventory can be someone’s <span className="text-brand">next step.</span></h1>
              <p className="mt-7 max-w-[510px] text-[17px] leading-7 tracking-[-0.02em] text-ink/60 sm:text-[19px] sm:leading-8">MediFind helps independent pharmacies show up when their community needs them most. One simple network, more useful connections.</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"><Link to="/pharmacist-auth" className="group inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-sm font-extrabold text-cream transition-transform hover:-translate-y-0.5">Join the network <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></Link><Link to="/#how-it-works" className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-extrabold text-ink/60 transition-colors hover:text-ink">See how it works <ArrowRight className="h-4 w-4" /></Link></div>
              <div className="mt-10 flex items-center gap-3 text-xs font-bold text-ink/45"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E2F8C0] text-brand"><ShieldCheck className="h-4 w-4" /></span><span>Built for local teams. Designed for real life.</span></div>
            </div>
            <div className="relative mx-auto w-full max-w-[520px] lg:mx-0 lg:justify-self-end">
              <div className="absolute -right-3 -top-5 z-10 flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-2 text-[11px] font-extrabold text-ink shadow-[0_12px_30px_rgba(16,35,31,0.1)] sm:-right-5 sm:top-3"><span className="h-2 w-2 rounded-full bg-brand" />Profile live</div>
              <div className="relative overflow-hidden rounded-[32px] bg-ink p-4 shadow-[0_28px_70px_rgba(16,35,31,0.22)] sm:p-5"><div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[30px] border-brand/20" /><div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full border-[30px] border-lime/10" /><div className="relative rounded-[23px] bg-[#F7F8F0] p-4 sm:p-5"><div className="flex items-start justify-between border-b border-ink/10 pb-5"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-lime text-ink"><Building2 className="h-5 w-5" /></span><div><p className="text-sm font-extrabold text-ink">Sahyadri Pharmacy</p><p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-ink/45"><MapPin className="h-3 w-3" />Indiranagar, Bengaluru</p></div></div><Sparkles className="h-4 w-4 text-brand" /></div><div className="mt-5 grid grid-cols-2 gap-2"><div className="rounded-[14px] bg-white px-3 py-3"><p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink/35">Active listings</p><p className="mt-1 text-xl font-extrabold tracking-[-0.06em] text-ink">164</p></div><div className="rounded-[14px] bg-white px-3 py-3"><p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink/35">Nearby searches</p><p className="mt-1 text-xl font-extrabold tracking-[-0.06em] text-ink">9</p></div></div><div className="mt-5 rounded-[17px] bg-white p-4"><div className="flex items-center justify-between"><p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">Your availability</p><span className="text-[10px] font-extrabold text-brand">Updated now</span></div><div className="mt-4 space-y-3">{["Dolo 650", "Metformin 500mg", "Azithromycin 500mg"].map((medicine) => <div key={medicine} className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand/10 text-brand"><Pill className="h-3.5 w-3.5" /></span><span className="text-[11px] font-extrabold text-ink">{medicine}</span></div><span className="flex items-center gap-1 text-[9px] font-extrabold text-brand"><span className="h-1.5 w-1.5 rounded-full bg-brand" />In stock</span></div>)}</div></div></div></div>
              <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-[18px] bg-white px-4 py-3 shadow-[0_14px_35px_rgba(16,35,31,0.12)] sm:flex"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E2F8C0] text-brand"><Clock3 className="h-4 w-4" /></span><div><p className="text-[10px] font-extrabold text-ink">Less time on the phone</p><p className="mt-0.5 text-[10px] font-semibold text-ink/45">More time with your patients</p></div></div>
            </div>
          </div>
        </section>

        <section className="border-y border-ink/10 bg-white/55 px-5 py-8 sm:px-8 lg:px-10"><div className="mx-auto grid max-w-[1240px] grid-cols-1 divide-y divide-ink/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0"><div className="flex items-center gap-3 py-4 sm:justify-start sm:py-1"><p className="font-display text-3xl font-extrabold tracking-[-0.07em] text-ink">2,840+</p><p className="max-w-[110px] text-[11px] font-bold leading-4 text-ink/45">pharmacies already connected</p></div><div className="flex items-center gap-3 py-4 sm:justify-center sm:py-1"><p className="font-display text-3xl font-extrabold tracking-[-0.07em] text-ink">40k+</p><p className="max-w-[110px] text-[11px] font-bold leading-4 text-ink/45">people finding care across India</p></div><div className="flex items-center gap-3 py-4 sm:justify-end sm:py-1"><p className="font-display text-3xl font-extrabold tracking-[-0.07em] text-ink">12 min</p><p className="max-w-[110px] text-[11px] font-bold leading-4 text-ink/45">saved on an average search</p></div></div></section>

        <section className="px-5 py-24 sm:px-8 lg:px-10 lg:py-32"><div className="mx-auto max-w-[1240px]"><div className="max-w-[620px]"><p className="mb-4 font-mono text-[11px] font-medium uppercase tracking-[0.17em] text-brand">A better way to be found</p><h2 className="font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.07em] text-ink sm:text-6xl">Simple tools for a more <span className="text-brand">visible</span> pharmacy.</h2></div><div className="mt-16 grid gap-4 md:grid-cols-3">{pharmacySteps.map((step, index) => { const Icon = step.icon; return <div key={step.number} className="group relative rounded-[26px] border border-ink/10 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_20px_45px_rgba(16,35,31,0.08)]"><div className="flex items-start justify-between"><span className="font-mono text-[11px] font-medium tracking-[0.14em] text-brand">{step.number}</span><span className="flex h-11 w-11 items-center justify-center rounded-full bg-cream text-brand transition-colors group-hover:bg-lime"><Icon className="h-5 w-5" /></span></div><h3 className="mt-16 font-display text-2xl font-extrabold tracking-[-0.055em] text-ink">{step.title}</h3><p className="mt-3 text-sm font-semibold leading-6 text-ink/50">{step.copy}</p>{index < pharmacySteps.length - 1 ? <ArrowRight className="absolute -right-5 top-1/2 z-10 hidden h-5 w-5 text-ink/25 md:block" /> : null}</div> })}</div></div></section>

        <section className="bg-ink px-5 py-20 text-cream sm:px-8 lg:px-10 lg:py-28"><div className="mx-auto grid max-w-[1240px] items-center gap-14 lg:grid-cols-[1fr_0.9fr] lg:gap-24"><div><div className="mb-6 flex h-12 w-12 items-center justify-center rounded-[15px] bg-lime text-ink"><BarChart3 className="h-5 w-5" /></div><p className="mb-4 font-mono text-[11px] font-medium uppercase tracking-[0.17em] text-brand-light">Your community is looking</p><h2 className="max-w-[560px] font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.07em] sm:text-5xl">Make the next answer <span className="text-lime">easier to find.</span></h2><p className="mt-6 max-w-[480px] text-sm font-semibold leading-6 text-cream/55">The right availability signal can save someone a long trip, a dozen calls, and a lot of uncertainty.</p></div><div className="rounded-[28px] border border-white/10 bg-white/[0.06] p-6 sm:p-8"><div className="flex items-center justify-between border-b border-white/10 pb-5"><div><p className="text-sm font-extrabold">What you get with MediFind</p><p className="mt-1 text-[11px] font-semibold text-cream/40">A clearer connection to your community</p></div><Building2 className="h-5 w-5 text-lime" /></div><div className="space-y-5 pt-6">{pharmacyBenefits.map((benefit) => <div key={benefit} className="flex items-center gap-3"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime text-ink"><Check className="h-3 w-3" strokeWidth={3} /></span><span className="text-sm font-bold text-cream/75">{benefit}</span></div>)}</div></div></div></section>

        <section className="px-5 py-24 sm:px-8 lg:px-10 lg:py-32"><div className="mx-auto max-w-[760px] text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[15px] bg-lime text-ink"><Building2 className="h-5 w-5" /></span><h2 className="mt-7 font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.075em] text-ink sm:text-6xl">Be there when your community needs you.</h2><p className="mx-auto mt-6 max-w-[480px] text-sm font-semibold leading-6 text-ink/50">Join MediFind and make your pharmacy part of a more helpful healthcare network.</p><Link to="/pharmacist-auth" className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-extrabold text-cream transition-transform hover:-translate-y-0.5">Join the network <ArrowRight className="h-4 w-4" /></Link></div></section>
      </main>
      <SiteFooter />
    </div>
  );
}
