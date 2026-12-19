import Link from "next/link";
import { ArrowRight, BrainCircuit, Layers, ShieldCheck, Zap } from "lucide-react";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { HeroInteractivePreview } from "@/components/HeroInteractivePreview";
import { MemoryMarquee } from "@/components/MemoryMarquee";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip text-slate-900">
      {/* Ambient floating soft orbs for cool glass depth */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 top-20 h-96 w-96 rounded-full bg-sky-200/50 blur-3xl animate-orb-slow" />
        <div className="absolute right-0 top-10 h-[28rem] w-[28rem] rounded-full bg-violet-200/45 blur-3xl animate-orb-slower" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-teal-200/40 blur-3xl animate-orb-slow" />
      </div>

      {/* Floating glass navbar */}
      <header className="sticky top-4 z-30 mx-auto max-w-5xl px-4">
        <div className="glass-strong flex h-14 items-center justify-between px-4 sm:px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Layers className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              SupportMemory
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[13px] font-medium text-slate-600 md:flex">
            <a href="#compare" className="transition hover:text-slate-950">Compare</a>
            <a href="#how" className="transition hover:text-slate-950">How it works</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-secondary rounded-full px-3.5 py-1.5 text-xs">
              Sign in
            </Link>
            <Link href="/dashboard" className="btn-primary rounded-full px-4 py-1.5 text-xs">
              Open App <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero — simple, airy, instantly understandable */}
      <section className="mx-auto max-w-5xl px-6 pb-12 pt-16 text-center sm:pt-24">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/85 bg-white/60 px-3.5 py-1 text-xs font-medium text-slate-700 shadow-sm backdrop-blur-xl">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-500 animate-pulse-dot" />
          Powered by Hindsight · Groq · Neon
        </span>

        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-[-0.03em] text-slate-900 sm:text-6xl sm:leading-[1.08]">
          Support that remembers every customer.
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base text-slate-600 sm:text-lg">
          Customers never repeat what broke or what they already tried.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/dashboard" className="btn-primary rounded-full px-6 py-2.5 text-sm">
            Try the Demo <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="#compare" className="btn-secondary rounded-full px-6 py-2.5 text-sm">
            See Before vs After
          </a>
        </div>

        {/* Interactive mouse-tilt memory playback card */}
        <HeroInteractivePreview />
      </section>

      {/* Sliding glass memory strip */}
      <div className="mx-auto max-w-6xl px-4 pb-12">
        <MemoryMarquee />
      </div>

      {/* Draggable Before vs After Glass Card */}
      <section id="compare" className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Drag to compare
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Same customer message. Left forgets everything. Right remembers.
          </p>
        </div>

        <BeforeAfterSlider
          illustrative
          recalledCount={3}
          customerLabel="Rahul Sharma"
          incomingMessage="The upload problem is still happening."
          beforeBody={`Sorry you're having trouble!\n\n• What file size are you uploading?\n• Which browser do you use?\n• Did you try reinstalling the app?`}
          afterBody={`Welcome back, Rahul. You're on Chrome 131 (Windows 11).\n\n• Small PDFs (< 2 MB) already worked.\n• Reinstalling already failed — let's skip it.\n\nNext step: check your Network tab for an upload timeout or size error.`}
        />
      </section>

      {/* Simple 3-card overview */}
      <section id="how" className="mx-auto max-w-5xl px-6 py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: BrainCircuit,
              title: "Remembers fixes",
              text: "Saves what worked and what failed in each customer's private memory bank.",
            },
            {
              icon: Zap,
              title: "Faster replies",
              text: "Instant briefings and smart next steps without reading old tickets.",
            },
            {
              icon: ShieldCheck,
              title: "Safe by default",
              text: "Hides passwords, blocks prompt tricks, and sends urgent issues to humans.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="card card-hover p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 text-teal-700 shadow-sm border border-white">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="mx-auto max-w-5xl px-6 pb-10 pt-2 text-center text-xs text-slate-500">
        Synthetic demo data · Private per-customer memory ·{" "}
        <Link href="/login" className="font-medium text-slate-800 hover:underline">
          Sign in
        </Link>
      </footer>
    </div>
  );
}
