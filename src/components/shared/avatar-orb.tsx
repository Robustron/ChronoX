import { cn } from "@/lib/utils";

const colorMap = {
  AY: "from-[#7a8cff] to-[#7be4ff]",
  VH: "from-[#a46eff] to-[#7a8cff]",
  PS: "from-[#58d3a7] to-[#7be4ff]",
  EM: "from-[#f6c177] to-[#7a8cff]",
  LO: "from-[#ff8ab3] to-[#7a8cff]",
};

export function AvatarOrb({
  initials,
  className,
}: {
  initials: string;
  className?: string;
}) {
  const gradient = colorMap[initials as keyof typeof colorMap] ?? "from-[#7a8cff] to-[#7be4ff]";

  return (
    <div
      className={cn(
        "flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-semibold tracking-[0.16em] text-slate-950 shadow-[0_18px_36px_rgba(122,140,255,0.22)]",
        gradient,
        className,
      )}
    >
      {initials}
    </div>
  );
}
