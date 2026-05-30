import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ href = "/", className = "" }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-3", className)}>
      <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-[rgba(10,14,27,0.72)]">
        <div className="absolute inset-1 rounded-[14px] bg-gradient-to-br from-[rgba(122,140,255,0.85)] to-[rgba(123,228,255,0.85)]" />
        <span className="relative z-10 text-sm font-bold tracking-[0.28em] text-slate-950">
          CX
        </span>
      </div>
      <div className="leading-none">
        <div className="font-[var(--font-heading)] text-lg font-semibold tracking-[0.22em] text-white">
          CRONOX
        </div>
        <div className="mt-1 text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
          Dynamic Time Intelligence
        </div>
      </div>
    </Link>
  );
}
