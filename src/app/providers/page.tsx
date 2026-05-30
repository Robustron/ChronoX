import Link from "next/link";
import { Gauge, ShieldCheck, Sparkles } from "lucide-react";
import { NavHeader } from "@/components/shared/nav-header";
import { SectionTitle } from "@/components/shared/section-title";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";
import { buttonVariants } from "@/components/ui/button";

export default function ProvidersPage() {
  return (
    <div className="pb-20">
      <NavHeader />
      <div className="container-shell space-y-10 py-18">
        <SectionTitle
          eyebrow="For Providers"
          title="A control plane for experts whose attention quality commands premium value."
          description="CronoX helps lawyers, architects, strategists, consultants, and advisors surface live readiness, rate movement, token inventory, and review-backed trust in one place."
        />
        <div className="grid gap-6 lg:grid-cols-3">
          {[
            {
              icon: Gauge,
              title: "Live pricing authority",
              copy: "See dynamic rate changes every refresh cycle and understand exactly why your premium moved.",
            },
            {
              icon: Sparkles,
              title: "Performance storytelling",
              copy: "Turn biometric stability into a focus badge seekers can immediately understand and value.",
            },
            {
              icon: ShieldCheck,
              title: "Trust compounding",
              copy: "Every completion and review strengthens your profile with persistent history and analytics.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Panel key={item.title} className="rounded-[30px] p-7">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[rgba(122,140,255,0.12)] text-[var(--accent-cyan)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-6 font-[var(--font-heading)] text-2xl font-semibold text-white">
                  {item.title}
                </h2>
                <p className="mt-4 text-sm leading-7 text-[var(--foreground-soft)]">{item.copy}</p>
              </Panel>
            );
          })}
        </div>

        <Panel className="rounded-[34px] p-8">
          <Badge variant="accent" className="w-fit">
            What You Control
          </Badge>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {[
              "Profile identity, category, positioning, and base rate",
              "Biometric and focus dashboard visibility",
              "Token inventory for active, booked, and completed slots",
              "Incoming requests, completed sessions, reviews, and analytics",
            ].map((item) => (
              <div key={item} className="rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-5 text-sm text-[var(--foreground-soft)]">
                {item}
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/provider" className={buttonVariants()}>
              Enter Provider Portal
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
