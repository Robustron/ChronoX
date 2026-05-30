import type { ReactNode } from "react";
import { Badge } from "../ui/badge";

export function SectionTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl space-y-4">
        <Badge variant="accent" className="w-fit">
          {eyebrow}
        </Badge>
        <div className="space-y-3">
          <h2 className="font-[var(--font-heading)] text-3xl font-semibold tracking-tight text-white md:text-4xl">
            {title}
          </h2>
          <p className="max-w-xl text-base leading-7 text-[var(--foreground-soft)]">
            {description}
          </p>
        </div>
      </div>
      {action}
    </div>
  );
}
