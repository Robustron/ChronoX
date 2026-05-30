import type { ReactNode } from "react";
import { Panel } from "../ui/panel";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Panel className="rounded-[28px] border-dashed border-white/10 bg-[rgba(11,16,29,0.56)] p-8 text-center">
      <div className="mx-auto max-w-md space-y-3">
        <h3 className="font-[var(--font-heading)] text-2xl font-semibold text-white">{title}</h3>
        <p className="text-sm leading-7 text-[var(--foreground-soft)]">{description}</p>
        {action ? <div className="pt-3">{action}</div> : null}
      </div>
    </Panel>
  );
}
