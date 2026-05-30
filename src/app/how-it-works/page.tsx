import Link from "next/link";
import { BrainCircuit, Clock3, DatabaseZap, Waves } from "lucide-react";
import { NavHeader } from "@/components/shared/nav-header";
import { SectionTitle } from "@/components/shared/section-title";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";
import { buttonVariants } from "@/components/ui/button";

const stages = [
  {
    icon: BrainCircuit,
    title: "Biometric simulation",
    copy: "Each provider receives realistic demo metrics for sleep, heart rate, HRV, exercise, screen time, and sleep hours. The engine nudges them on a timed cadence to mimic believable variation.",
  },
  {
    icon: Waves,
    title: "Weighted focus scoring",
    copy: "CronoX normalizes health signals and applies a weighted model so better recovery, healthier HRV, balanced heart rate, exercise, and lower screen drag push the score upward.",
  },
  {
    icon: Clock3,
    title: "Tokenized time inventory",
    copy: "Future 15-minute windows become active token objects carrying slot start, slot end, focus score snapshot, rate snapshot, and lifecycle state.",
  },
  {
    icon: DatabaseZap,
    title: "Shared realtime state",
    copy: "Booking requests, acceptance, completion, review creation, and simulation ticks emit platform events that refresh both portals off the same source of truth.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="pb-20">
      <NavHeader />
      <div className="container-shell space-y-10 py-18">
        <SectionTitle
          eyebrow="System Narrative"
          title="CronoX treats premium professional time like a dynamic performance asset."
          description="The MVP couples pricing intelligence, token inventory, and synchronized portal state so every stakeholder sees a consistent picture of value."
        />

        <div className="grid gap-6 lg:grid-cols-2">
          {stages.map((stage) => {
            const Icon = stage.icon;
            return (
              <Panel key={stage.title} className="rounded-[30px] p-7">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[rgba(122,140,255,0.12)] text-[var(--accent-cyan)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-6 font-[var(--font-heading)] text-2xl font-semibold text-white">
                  {stage.title}
                </h2>
                <p className="mt-4 text-sm leading-7 text-[var(--foreground-soft)]">{stage.copy}</p>
              </Panel>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <Panel className="rounded-[30px] p-7">
            <Badge variant="accent" className="w-fit">
              Pricing Formula
            </Badge>
            <div className="mt-5 rounded-[26px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-6 font-[var(--font-heading)] text-2xl text-white">
              dynamicRate = baseRate × focusMultiplier × demandMultiplier × reputationMultiplier
            </div>
            <p className="mt-5 text-sm leading-7 text-[var(--foreground-soft)]">
              The formula stays understandable for an MVP while still making live rate movement feel rational and defensible to both sides of the marketplace.
            </p>
          </Panel>
          <Panel className="rounded-[30px] p-7">
            <Badge variant="success" className="w-fit">
              Realtime Event Spine
            </Badge>
            <div className="mt-6 space-y-3">
              {[
                "simulation.tick",
                "provider.updated",
                "tokens.updated",
                "booking.requested",
                "booking.accepted",
                "booking.completed",
                "review.created",
              ].map((eventName) => (
                <div key={eventName} className="rounded-[20px] border border-white/10 bg-[rgba(11,16,29,0.72)] px-4 py-3 text-sm text-white">
                  {eventName}
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/seeker" className={buttonVariants()}>
            Open Seeker Portal
          </Link>
          <Link href="/provider" className={buttonVariants({ variant: "secondary" })}>
            Open Provider Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
