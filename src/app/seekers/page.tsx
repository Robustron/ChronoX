import Link from "next/link";
import { Clock3, ShieldCheck, Star } from "lucide-react";
import { NavHeader } from "@/components/shared/nav-header";
import { SectionTitle } from "@/components/shared/section-title";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";
import { buttonVariants } from "@/components/ui/button";

export default function SeekersPage() {
  return (
    <div className="pb-20">
      <NavHeader />
      <div className="container-shell space-y-10 py-18">
        <SectionTitle
          eyebrow="For Seekers"
          title="Book experts with the confidence that the price reflects present performance."
          description="CronoX helps service seekers compare live rates, focus states, token windows, booking status, and review history in one coherent premium workflow."
        />

        <div className="grid gap-6 lg:grid-cols-3">
          {[
            {
              icon: Star,
              title: "Premium curation",
              copy: "Browse only high-cognitive providers across legal, AI, research, strategy, and advisory categories.",
            },
            {
              icon: Clock3,
              title: "Token-first booking",
              copy: "Reserve one or multiple 15-minute blocks and immediately see availability change across the system.",
            },
            {
              icon: ShieldCheck,
              title: "Transparent trust",
              copy: "Review dynamic rate history, focus labels, ratings, and recent reviews before you commit.",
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
          <Badge variant="success" className="w-fit">
            What You See
          </Badge>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {[
              "Marketplace cards with live rate, focus badge, rating, and token preview",
              "Detailed provider pages with expertise, reviews, and live token inventory",
              "Active booking status synchronized with provider actions",
              "History and review surfaces that persist across the full lifecycle",
            ].map((item) => (
              <div key={item} className="rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-5 text-sm text-[var(--foreground-soft)]">
                {item}
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/seeker" className={buttonVariants()}>
              Enter Seeker Portal
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
