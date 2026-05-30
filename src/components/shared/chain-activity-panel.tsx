"use client";

import type { ChainActivityRecord } from "@/types/domain";
import { formatSlot, timeAgo } from "@/lib/utils";
import { Badge } from "../ui/badge";
import { Panel } from "../ui/panel";
import { EmptyState } from "./empty-state";

function chainVariant(status: ChainActivityRecord["chainStatus"]) {
  switch (status) {
    case "RESERVED":
      return "warning";
    case "MINTED":
      return "accent";
    case "CONSUMED":
      return "success";
    case "VOIDED":
      return "muted";
    default:
      return "muted";
  }
}

function eventLabel(eventType: ChainActivityRecord["eventType"]) {
  switch (eventType) {
    case "PREPARED":
      return "Prepared";
    case "MINTED":
      return "Minted";
    case "RESERVED":
      return "Reserved";
    case "CONSUMED":
      return "Consumed";
    case "VOIDED":
      return "Voided";
    default:
      return eventType;
  }
}

function shortHash(value: string | null) {
  if (!value) {
    return "Pending";
  }

  return `${value.slice(0, 10)}...${value.slice(-6)}`;
}

export function ChainActivityPanel({
  title,
  description,
  events,
  emptyTitle,
  emptyDescription,
}: {
  title: string;
  description: string;
  events: ChainActivityRecord[];
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <Panel className="rounded-[32px] p-7">
      <div>
        <div className="text-xs uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
          Simulated On-Chain Ledger
        </div>
        <div className="mt-3 font-[var(--font-heading)] text-2xl font-semibold text-white">{title}</div>
        <div className="mt-2 max-w-2xl text-sm leading-7 text-[var(--foreground-soft)]">{description}</div>
      </div>

      <div className="mt-6 space-y-3">
        {events.length ? (
          events.map((event) => (
            <div
              key={event.id}
              className="rounded-[22px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-medium text-white">
                    {eventLabel(event.eventType)} time token
                    {event.providerName ? ` - ${event.providerName}` : ""}
                  </div>
                  <div className="mt-1 text-sm text-[var(--foreground-soft)]">
                    {formatSlot(event.tokenSlotStart)}
                  </div>
                </div>
                <Badge variant={chainVariant(event.chainStatus)}>{event.chainStatus}</Badge>
              </div>

              <div className="mt-4 grid gap-3 text-sm text-[var(--foreground-soft)] md:grid-cols-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.16em]">Simulated Tx</div>
                  <div className="mt-2 text-white">{shortHash(event.txHash)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-[0.16em]">Token</div>
                  <div className="mt-2 text-white">{event.tokenId.slice(0, 18)}...</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-[0.16em]">Occurred</div>
                  <div className="mt-2 text-white">{timeAgo(event.createdAt)}</div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <EmptyState title={emptyTitle} description={emptyDescription} />
        )}
      </div>
    </Panel>
  );
}
