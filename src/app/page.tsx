"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { ArrowRight, BrainCircuit, Clock3, Gauge, ShieldCheck, ChevronRight, ChevronLeft } from "lucide-react";
import { NavHeader } from "@/components/shared/nav-header";
import { SectionTitle } from "@/components/shared/section-title";
import { buttonVariants } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const platformStories = [
  {
    icon: BrainCircuit,
    title: "Focus score intelligence",
    description: "CronoX simulates biometric telemetry, recalculates provider readiness, and surfaces a transparent focus label seekers can trust.",
  },
  {
    icon: Gauge,
    title: "Dynamic pricing every cycle",
    description: "Base rates move with performance, reputation, and demand so premium attention is priced intelligently instead of statically.",
  },
  {
    icon: Clock3,
    title: "15-minute tokenized blocks",
    description: "Every booking starts as a time token with context-rich metadata, making it easy to reserve, manage, and later map to on-chain assets.",
  },
];

const journeySteps = [
  "Provider biometrics refresh on the CronoX engine cadence.",
  "Focus score and dynamic rate reprice all future active tokens.",
  "Seekers browse premium experts with live rate and focus context.",
  "Bookings sync instantly into the provider command surface.",
  "Completion, reviews, and history persist across both portals.",
];

export default function Home() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const totalSlides = 5;

  const handleScroll = () => {
    if (containerRef.current) {
      const scrollLeft = containerRef.current.scrollLeft;
      const width = containerRef.current.clientWidth;
      const slideIndex = Math.round(scrollLeft / width);
      setCurrentSlide(slideIndex);
    }
  };

  const scrollToSlide = (index: number) => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        left: index * containerRef.current.clientWidth,
        behavior: 'smooth'
      });
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-[var(--background)]">
      <div className="absolute top-0 z-50 w-full">
        <NavHeader />
      </div>

      <div 
        ref={containerRef}
        className="slider-container h-full w-full pt-20"
        onScroll={handleScroll}
      >
        {/* Slide 1: Hero */}
        <section className="slide-item hero-grid">
          <div className="container-shell grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center w-full max-w-7xl">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="space-y-8"
            >
              <Badge variant="accent" className="w-fit">
                Time, performance, and trust - priced intelligently
              </Badge>
              <div className="space-y-6">
                <h1 className="max-w-4xl font-[var(--font-heading)] text-5xl font-semibold leading-[1.04] tracking-tight text-white md:text-7xl">
                  Premium expert time,
                  <span className="text-gradient"> dynamically valued in realtime.</span>
                </h1>
                <p className="max-w-2xl text-lg leading-8 text-[var(--foreground-soft)]">
                  CronoX is a high-trust marketplace for lawyers, AI architects, strategists,
                  researchers, and advisors whose mental performance directly shapes outcome quality.
                </p>
              </div>

              <div className="flex flex-col gap-4 sm:flex-row">
                <Link href="/auth?next=/seeker" className={buttonVariants({ size: "lg" })}>
                  Enter Seeker Portal
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
                <Link href="/auth?next=/provider" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  Enter Provider Portal
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotateY: 15 }}
              whileInView={{ opacity: 1, scale: 1, rotateY: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
              className="animate-float"
            >
              <Panel className="overflow-hidden p-0">
                <div className="border-b border-white/10 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                        Live Valuation Engine
                      </div>
                      <div className="mt-3 font-[var(--font-heading)] text-2xl font-semibold text-white">
                        Ananya Rao - Peak Flow
                      </div>
                    </div>
                    <div className="rounded-full bg-[rgba(123,228,255,0.12)] px-3 py-2 text-sm text-[var(--accent-cyan)] shadow-[0_0_15px_rgba(123,228,255,0.3)]">
                      Focus 91
                    </div>
                  </div>
                </div>
                <div className="grid gap-4 p-6 sm:grid-cols-2">
                  <div className="rounded-[26px] border border-white/10 bg-[rgba(8,12,23,0.5)] p-5 backdrop-blur-md">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                      Current Rate
                    </div>
                    <div className="mt-3 font-[var(--font-heading)] text-4xl font-semibold text-white">
                      $1,034
                    </div>
                    <div className="mt-2 text-sm text-[var(--success)]">+8.6% from previous cycle</div>
                  </div>
                  <div className="rounded-[26px] border border-white/10 bg-[rgba(8,12,23,0.5)] p-5 backdrop-blur-md">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                      Token Window
                    </div>
                    <div className="mt-3 space-y-2">
                      {["9:00 AM", "9:15 AM", "9:30 AM"].map((slot) => (
                        <div
                          key={slot}
                          className="rounded-2xl border border-[rgba(123,228,255,0.16)] bg-[rgba(123,228,255,0.08)] px-4 py-3 text-sm text-white hover:bg-[rgba(123,228,255,0.15)] transition-colors cursor-pointer"
                        >
                          {slot} - 15 min token
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Panel>
            </motion.div>
          </div>
        </section>

        {/* Slide 2: Portal Selection */}
        <section className="slide-item">
          <div className="container-shell w-full max-w-7xl space-y-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <SectionTitle
                eyebrow="Portal Selection"
                title="One product story, two premium operating surfaces."
                description="Visitors can understand the model on the marketing site and then step into the right operational portal without losing context."
              />
            </motion.div>
            
            <div className="grid gap-8 lg:grid-cols-2">
              <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.2 }}>
                <Panel className="p-10 h-full flex flex-col justify-between">
                  <div className="space-y-5">
                    <Badge variant="success" className="w-fit shadow-[0_0_15px_rgba(103,232,181,0.3)]">
                      For Service Seekers
                    </Badge>
                    <h3 className="font-[var(--font-heading)] text-3xl font-semibold text-white">
                      Book specialists by live focus state, not stale profile pricing.
                    </h3>
                    <p className="text-base leading-8 text-[var(--foreground-soft)]">
                      Browse high-cognitive providers, compare dynamic rates, inspect token availability,
                      and keep your booking, completion, and review history in one place.
                    </p>
                  </div>
                  <div className="mt-8">
                    <Link href="/auth?next=/seeker" className={buttonVariants()}>
                      Enter Seeker Portal
                    </Link>
                  </div>
                </Panel>
              </motion.div>

              <motion.div initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.4 }}>
                <Panel className="p-10 h-full flex flex-col justify-between">
                  <div className="space-y-5">
                    <Badge variant="accent" className="w-fit shadow-[0_0_15px_rgba(122,140,255,0.3)]">
                      For Service Providers
                    </Badge>
                    <h3 className="font-[var(--font-heading)] text-3xl font-semibold text-white">
                      Turn peak cognitive performance into transparent pricing power.
                    </h3>
                    <p className="text-base leading-8 text-[var(--foreground-soft)]">
                      Manage your profile, watch simulated biometrics evolve, see dynamic rate changes,
                      and act on live booking requests from the provider control plane.
                    </p>
                  </div>
                  <div className="mt-8">
                    <Link href="/auth?next=/provider" className={buttonVariants({ variant: "secondary" })}>
                      Enter Provider Portal
                    </Link>
                  </div>
                </Panel>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Slide 3: How it Works */}
        <section className="slide-item">
          <div className="container-shell w-full max-w-7xl space-y-12">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <SectionTitle
                eyebrow="How CronoX Works"
                title="A valuation loop designed for mental-performance services."
                description="The MVP couples focus scoring, dynamic pricing, tokenization, and shared realtime state into a marketplace that behaves like an intelligent operating system."
              />
            </motion.div>

            <div className="grid gap-6 lg:grid-cols-3">
              {platformStories.map((story, i) => {
                const Icon = story.icon;
                return (
                  <motion.div key={story.title} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: i * 0.15 }}>
                    <Panel className="p-8 h-full">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[rgba(122,140,255,0.12)] text-[var(--accent-cyan)] shadow-[0_0_20px_rgba(123,228,255,0.2)]">
                        <Icon className="h-6 w-6" />
                      </div>
                      <h3 className="mt-6 font-[var(--font-heading)] text-2xl font-semibold text-white">
                        {story.title}
                      </h3>
                      <p className="mt-4 text-sm leading-7 text-[var(--foreground-soft)]">
                        {story.description}
                      </p>
                    </Panel>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Slide 4: Lifecycle */}
        <section className="slide-item">
          <div className="container-shell w-full max-w-7xl grid gap-8 lg:grid-cols-[1.05fr_0.95fr] items-center">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }}>
              <Panel className="p-10">
                <SectionTitle
                  eyebrow="Lifecycle"
                  title="Booking, completion, review, and history stay in sync."
                  description="Every mutation is shared across both portals. A seeker request becomes a provider queue item, provider completion unlocks seeker review, and that review flows back into provider trust signals."
                />
                <div className="mt-10 space-y-4">
                  {journeySteps.map((step, index) => (
                    <div
                      key={step}
                      className="group flex items-start gap-4 rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-4 transition-all hover:bg-[rgba(11,16,29,0.9)] hover:border-white/20 hover:scale-[1.02]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[rgba(122,140,255,0.14)] text-sm font-semibold text-white group-hover:bg-[var(--accent)] group-hover:text-black transition-colors">
                        {index + 1}
                      </div>
                      <p className="pt-1 text-sm leading-7 text-[var(--foreground-soft)] group-hover:text-white transition-colors">{step}</p>
                    </div>
                  ))}
                </div>
              </Panel>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.2 }}>
              <Panel className="p-10">
                <SectionTitle
                  eyebrow="Why Better"
                  title="Static marketplaces ignore the quality of present attention."
                  description="CronoX rewards providers when their operating state is strongest and gives seekers transparent signals about what they are actually buying right now."
                />
                <div className="mt-10 grid gap-6">
                  {[
                    ["Dynamic, not static", "Rates move with focus, demand, and reputation."],
                    ["Context-rich tokens", "Each 15-minute block carries timing, focus, and price snapshots."],
                    ["Shared trust loop", "Completion and review data reinforce a realtime reputation layer."],
                  ].map(([title, copy]) => (
                    <div key={title} className="rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-6 transition hover:border-[var(--accent-cyan)] hover:shadow-[0_0_20px_rgba(123,228,255,0.15)]">
                      <div className="flex items-center gap-4">
                        <ShieldCheck className="h-6 w-6 text-[var(--accent-cyan)]" />
                        <div className="font-medium text-white text-lg">{title}</div>
                      </div>
                      <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">{copy}</p>
                    </div>
                  ))}
                </div>
              </Panel>
            </motion.div>
          </div>
        </section>

        {/* Slide 5: CTA */}
        <section className="slide-item">
          <div className="container-shell w-full max-w-5xl">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7 }}>
              <Panel className="overflow-hidden p-0">
                <div className="grid gap-10 p-12 lg:grid-cols-[1fr_auto] lg:items-center">
                  <div className="space-y-6">
                    <Badge variant="accent" className="w-fit shadow-[0_0_15px_rgba(122,140,255,0.4)]">
                      Investor Demo Ready
                    </Badge>
                    <h2 className="max-w-3xl font-[var(--font-heading)] text-5xl font-semibold text-white leading-tight">
                      Bring adaptive valuation, premium booking flow, and synchronized trust analytics
                      into one cinematic marketplace experience.
                    </h2>
                  </div>
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <Link href="/auth?next=/seeker" className={cn(buttonVariants({ size: "lg" }), "justify-center shadow-[0_0_20px_rgba(122,140,255,0.3)]")}>
                      Explore As Seeker
                    </Link>
                    <Link
                      href="/auth?next=/provider"
                      className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "justify-center")}
                    >
                      Operate As Provider
                    </Link>
                  </div>
                </div>
                <div className="border-t border-white/10 bg-[rgba(8,12,23,0.6)] px-12 py-6 text-sm text-[var(--foreground-soft)] backdrop-blur-md">
                  CronoX positions professional time as a performant asset class, not a commodity listing.
                </div>
              </Panel>
            </motion.div>
          </div>
        </section>
      </div>

      {/* Slide Navigation Controls */}
      <div className="absolute bottom-8 left-0 right-0 z-50 flex justify-center items-center gap-6">
        <button 
          onClick={() => scrollToSlide(Math.max(0, currentSlide - 1))}
          disabled={currentSlide === 0}
          className="p-3 rounded-full bg-[rgba(255,255,255,0.1)] backdrop-blur-md text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[rgba(255,255,255,0.2)] transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        
        <div className="flex gap-3">
          {Array.from({ length: totalSlides }).map((_, i) => (
            <button
              key={i}
              onClick={() => scrollToSlide(i)}
              className={cn(
                "h-2 rounded-full transition-all duration-300",
                currentSlide === i ? "w-8 bg-[var(--accent-cyan)] shadow-[0_0_10px_rgba(123,228,255,0.5)]" : "w-2 bg-white/30 hover:bg-white/60"
              )}
            />
          ))}
        </div>

        <button 
          onClick={() => scrollToSlide(Math.min(totalSlides - 1, currentSlide + 1))}
          disabled={currentSlide === totalSlides - 1}
          className="p-3 rounded-full bg-[rgba(255,255,255,0.1)] backdrop-blur-md text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[rgba(255,255,255,0.2)] transition-colors"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
