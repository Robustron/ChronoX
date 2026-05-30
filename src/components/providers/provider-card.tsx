import Link from "next/link";
import { Star } from "lucide-react";
import { Panel } from "../ui/panel";
import { buttonVariants } from "../ui/button";
import { AvatarOrb } from "../shared/avatar-orb";
import { FocusBadge } from "../shared/focus-badge";
import { cn, formatCurrency } from "@/lib/utils";
import type { ProviderCardModel } from "@/types/domain";

export function ProviderCard({
  provider,
  detailHref,
}: {
  provider: ProviderCardModel;
  detailHref: string;
}) {
  return (
    <Panel className="group flex h-full flex-col gap-5 rounded-[28px] p-6 transition duration-300 hover:-translate-y-1 hover:border-[rgba(123,228,255,0.28)]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <AvatarOrb initials={provider.profileImage} />
          <div className="space-y-1">
            <h3 className="font-[var(--font-heading)] text-xl font-semibold text-white">
              {provider.name}
            </h3>
            <p className="text-sm text-[var(--foreground-soft)]">{provider.title}</p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-sm text-white">
          <Star className="h-4 w-4 fill-[#f6c177] text-[#f6c177]" />
          {provider.rating.toFixed(1)}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <FocusBadge label={provider.biometrics.focusLabel} score={provider.biometrics.focusScore} />
        <div className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
          {provider.category}
        </div>
      </div>

      <p className="text-sm leading-7 text-[var(--foreground-soft)]">{provider.bio}</p>

      <div className="flex flex-wrap gap-2 text-xs text-[var(--foreground-soft)]">
        {provider.expertiseTags.map((tag) => (
          <span key={tag} className="rounded-full border border-white/10 px-3 py-1">
            {tag}
          </span>
        ))}
      </div>

      <div className="grid gap-4 rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.68)] p-4 sm:grid-cols-2">
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
            Live Rate
          </div>
          <div className="mt-2 font-[var(--font-heading)] text-2xl font-semibold text-white">
            {formatCurrency(provider.currentRateCents)}
          </div>
          <div className="mt-1 text-sm text-[var(--foreground-soft)]">
            {provider.activeTokenCount} active tokens
          </div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
            Availability
          </div>
          <div className="mt-2 text-sm leading-7 text-white">{provider.availabilitySummary}</div>
        </div>
      </div>

      <div className="mt-auto">
        <Link href={detailHref} className={cn(buttonVariants(), "w-full")}>
          Book Now
        </Link>
      </div>
    </Panel>
  );
}
