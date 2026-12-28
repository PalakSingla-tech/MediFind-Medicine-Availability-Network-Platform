import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleCheck,
  Clock3,
  MapPin,
  Pill,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

const networkStats = [
  { value: "2,840+", label: "connected pharmacies" },
  { value: "98.6%", label: "availability accuracy" },
  { value: "12 min", label: "average time saved" },
];

const steps = [
  {
    number: "01",
    title: "Start with what you need",
    copy: "Tell MediFind the medicine, dose, or brand you are looking for. No pharmacy phone tree required.",
    icon: Search,
  },
  {
    number: "02",
    title: "See useful options nearby",
    copy: "We show you pharmacies in your area with availability signals from the people who know their shelves best.",
    icon: MapPin,
  },
  {
    number: "03",
    title: "Choose with confidence",
    copy: "Compare distance and freshness, then move forward with a clearer idea of where to go next.",
    icon: CircleCheck,
  },
];

const principles = [
  { title: "Clear over complicated", copy: "The right information should feel easy to understand when you need it most." },
  { title: "Local over distant", copy: "We connect you with the pharmacies and people already part of your community." },
  { title: "Helpful over noisy", copy: "Every signal is designed to help you take one useful next step." },
];

export default function Index() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-cream text-ink">
      <SiteHeader />
      <main>
        <section className="relative isolate overflow-hidden px-5 pb-20 pt-10 sm:px-8 sm:pt-14 lg:px-10 lg:pb-28 lg:pt-20">
          <div className="absolute -left-40 top-28 -z-10 h-[520px] w-[520px] rounded-full bg-brand/10 blur-3xl" />
          <div className="absolute -right-32 top-10 -z-10 h-[430px] w-[430px] rounded-full bg-lime/20 blur-3xl" />
          <div className="mx-auto grid max-w-[1240px] items-center gap-14 lg:grid-cols-[minmax(0,1.04fr)_minmax(400px,0.96fr)] lg:gap-20">
            <div className="max-w-[650px]">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                The medicine availability network
              </div>
              <h1 className="max-w-[680px] font-display text-[clamp(3.55rem,7vw,6.7rem)] font-extrabold leading-[0.91] tracking-[-0.085em] text-ink">
                Find your medicine. <span className="text-brand">Keep moving.</span>
              </h1>
              <p className="mt-7 max-w-[510px] text-[17px] leading-7 tracking-[-0.02em] text-ink/60 sm:text-[19px] sm:leading-8">
                MediFind connects you to the pharmacies that have what you need, so getting your prescription never has to feel like a scavenger hunt.
              </p>
              <div className="mt-10 flex items-center gap-3 text-xs font-bold text-ink/45">
                <div className="flex -space-x-2">
                  {[
                    ["#F8B4A8", "AS"],
                    ["#9ED8C5", "RM"],
                    ["#C7B9EF", "NK"],
                    ["#FFD58C", "PS"],
                  ].map(([color, initials]) => (
                    <span key={initials} style={{ backgroundColor: color }} className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-cream text-[9px] font-extrabold text-ink/65">
                      {initials}
                    </span>
                  ))}
                </div>
                <span>Trusted by 40,000+ people across India</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[500px] lg:mx-0 lg:justify-self-end">
              <div className="absolute -right-3 -top-5 z-10 flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-2 text-[11px] font-extrabold text-ink shadow-[0_12px_30px_rgba(16,35,31,0.1)] sm:-right-5 sm:top-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E2F8C0] text-brand"><Check className="h-3 w-3" strokeWidth={3} /></span>
                Live network data
              </div>
              <div className="relative overflow-hidden rounded-[34px] bg-ink p-4 shadow-[0_28px_70px_rgba(16,35,31,0.24)] sm:p-5">
                <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[30px] border-brand/20" />
                <div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full border-[30px] border-lime/10" />
                <div className="relative rounded-[24px] bg-[#F7F8F0] p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-ink/40">Searching near</p>
                      <p className="mt-1 text-sm font-extrabold text-ink">Koramangala, Bengaluru <ChevronDown className="ml-1 inline h-3 w-3" /></p>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand"><MapPin className="h-4 w-4" /></span>
                  </div>
                  <div className="relative mt-5 h-[245px] overflow-hidden rounded-[18px] bg-[#DCE8DF]">
                    <div className="absolute inset-0 opacity-40 dot-grid" />
                    <div className="absolute -left-10 top-11 h-32 w-[125%] rotate-[20deg] rounded-[50%] border-[18px] border-[#B7D4C1]" />
                    <div className="absolute left-[38%] top-[-40px] h-[360px] w-16 rotate-[24deg] rounded-full border-[14px] border-[#C2DBCA]" />
                    <div className="absolute left-[12%] top-[32%] h-3 w-3 rounded-full bg-brand ring-4 ring-white/80" />
                    <div className="absolute left-[38%] top-[61%] h-3 w-3 rounded-full bg-brand ring-4 ring-white/80" />
                    <div className="absolute left-[69%] top-[31%] h-3 w-3 rounded-full bg-brand ring-4 ring-white/80" />
                    <div className="absolute left-[53%] top-[18%] flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full bg-ink text-cream shadow-lg"><Pill className="h-4 w-4" /></div>
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-[14px] border border-white/70 bg-white/85 px-3 py-2.5 backdrop-blur-sm">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E2F8C0] text-brand"><Pill className="h-3.5 w-3.5" /></span>
                        <div><p className="text-[10px] font-extrabold text-ink">Dolo 650</p><p className="text-[9px] font-semibold text-ink/45">3 pharmacies nearby</p></div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-ink/40" />
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-[14px] bg-white px-3 py-3"><p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink/35">Closest match</p><p className="mt-1 text-sm font-extrabold text-ink">0.4 miles</p></div>
                    <div className="rounded-[14px] bg-white px-3 py-3"><p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink/35">Updated</p><p className="mt-1 text-sm font-extrabold text-ink">2 min ago</p></div>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-[18px] bg-white px-4 py-3 shadow-[0_14px_35px_rgba(16,35,31,0.12)] sm:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E2F8C0] text-brand"><Clock3 className="h-4 w-4" /></span>
                <div><p className="text-[10px] font-extrabold text-ink">No more calling around</p><p className="mt-0.5 text-[10px] font-semibold text-ink/45">Save time when it matters</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-ink/10 bg-white/55 px-5 py-8 sm:px-8 lg:px-10">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 divide-y divide-ink/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {networkStats.map((stat) => <div key={stat.label} className="flex items-center gap-3 py-4 sm:justify-center sm:py-1 first:sm:justify-start last:sm:justify-end"><p className="font-display text-3xl font-extrabold tracking-[-0.07em] text-ink">{stat.value}</p><p className="max-w-[110px] text-[11px] font-bold leading-4 text-ink/45">{stat.label}</p></div>)}
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-12 px-5 py-24 sm:px-8 lg:px-10 lg:py-32">
          <div className="mx-auto max-w-[1240px]">
            <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
              <div className="max-w-[620px]"><p className="mb-4 font-mono text-[11px] font-medium uppercase tracking-[0.17em] text-brand">The simple way forward</p><h2 className="font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.07em] text-ink sm:text-5xl lg:text-6xl">Healthcare logistics, <span className="text-brand">humanized.</span></h2></div>
              <p className="max-w-[390px] text-sm font-semibold leading-6 text-ink/50 lg:pb-1">MediFind turns a frustrating search into a few clear steps, connecting people with local pharmacies and the medicine they need.</p>
            </div>
            <div className="mt-12 grid grid-cols-1 divide-y divide-ink/10 border-y border-ink/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="flex items-center gap-3 py-5 sm:justify-start sm:py-4"><p className="font-display text-3xl font-extrabold tracking-[-0.07em] text-ink">01</p><p className="max-w-[140px] text-[11px] font-bold leading-4 text-ink/45">search without the phone tag</p></div>
              <div className="flex items-center gap-3 py-5 sm:justify-center sm:py-4"><p className="font-display text-3xl font-extrabold tracking-[-0.07em] text-ink">02</p><p className="max-w-[140px] text-[11px] font-bold leading-4 text-ink/45">see what is nearby</p></div>
              <div className="flex items-center gap-3 py-5 sm:justify-end sm:py-4"><p className="font-display text-3xl font-extrabold tracking-[-0.07em] text-ink">03</p><p className="max-w-[140px] text-[11px] font-bold leading-4 text-ink/45">keep moving forward</p></div>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => { const Icon = step.icon; return <div key={step.number} className="group relative rounded-[26px] border border-ink/10 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_20px_45px_rgba(16,35,31,0.08)]"><div className="flex items-start justify-between"><span className="font-mono text-[11px] font-medium tracking-[0.14em] text-brand">{step.number}</span><span className="flex h-11 w-11 items-center justify-center rounded-full bg-cream text-brand transition-colors group-hover:bg-lime"><Icon className="h-5 w-5" /></span></div><h3 className="mt-16 font-display text-2xl font-extrabold tracking-[-0.055em] text-ink">{step.title}</h3><p className="mt-3 text-sm font-semibold leading-6 text-ink/50">{step.copy}</p>{index < steps.length - 1 ? <ArrowRight className="absolute -right-5 top-1/2 z-10 hidden h-5 w-5 text-ink/25 md:block" /> : null}</div> })}
            </div>
          </div>
        </section>

        <section className="bg-ink px-5 py-20 text-cream sm:px-8 lg:px-10 lg:py-28"><div className="mx-auto grid max-w-[1240px] items-center gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24"><div><div className="mb-6 flex h-12 w-12 items-center justify-center rounded-[15px] bg-lime text-ink"><ShieldCheck className="h-5 w-5" /></div><p className="mb-4 font-mono text-[11px] font-medium uppercase tracking-[0.17em] text-brand-light">What guides us</p><h2 className="max-w-[480px] font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.07em] sm:text-5xl">A better experience starts with <span className="text-lime">better principles.</span></h2></div><div className="grid gap-3">{principles.map((principle, index) => <div key={principle.title} className="flex gap-4 rounded-[20px] border border-white/10 bg-white/[0.06] p-5"><span className="font-mono text-[11px] font-medium text-brand-light">0{index + 1}</span><div><h3 className="text-sm font-extrabold text-cream">{principle.title}</h3><p className="mt-1.5 text-xs font-semibold leading-5 text-cream/50">{principle.copy}</p></div></div>)}</div></div></section>

        <section className="px-5 py-24 sm:px-8 lg:px-10 lg:py-32"><div className="mx-auto max-w-[780px] text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[15px] bg-lime text-ink"><Pill className="h-5 w-5" /></span><h2 className="mt-7 font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.075em] text-ink sm:text-6xl">The right medicine is out there. <span className="text-brand">Let’s find it.</span></h2><p className="mx-auto mt-6 max-w-[480px] text-sm font-semibold leading-6 text-ink/50">Join the network making medicine access feel a little more human.</p><Link to="/auth" className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-extrabold text-cream transition-transform hover:-translate-y-0.5">Get started <ArrowRight className="h-4 w-4" /></Link></div></section>
      </main>
      <SiteFooter />
    </div>
  );
}
