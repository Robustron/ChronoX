"use client";

import { useEffect, useMemo, useState } from "react";
import { Inbox, Sparkles } from "lucide-react";
import type { DemoContext, ProviderDashboardModel, BookingModel } from "@/types/domain";
import { useRealtimeResource } from "@/lib/use-realtime-resource";
import { fetchJson } from "@/lib/fetcher";
import { formatCurrency, formatSlot } from "@/lib/utils";
import { PortalShell } from "./portal-shell";
import { SectionTitle } from "../shared/section-title";
import { StatCard } from "../shared/stat-card";
import { LiveIndicator } from "../shared/live-indicator";
import { EmptyState } from "../shared/empty-state";
import { Panel } from "../ui/panel";
import { buttonVariants } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { FocusBadge } from "../shared/focus-badge";
import { AvatarOrb } from "../shared/avatar-orb";
import { RateTrendChart } from "../charts/rate-trend-chart";
import { FocusBreakdownChart } from "../charts/focus-breakdown-chart";
import { ReviewList } from "../providers/review-list";
import { ChainActivityPanel } from "../shared/chain-activity-panel";
import { useLiveBiometrics } from "@/lib/use-live-biometrics";

function bookingVariant(status: BookingModel["status"]) {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "PENDING":
      return "warning";
    case "ACCEPTED":
    case "IN_PROGRESS":
      return "accent";
    default:
      return "muted";
  }
}

function chainVariant(status: "PREPARED" | "RESERVED" | "MINTED" | "CONSUMED" | "VOIDED") {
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

function paymentVariant(status: "ORDER_CREATED" | "HELD_IN_ESCROW" | "RELEASED_TO_PROVIDER" | "REFUNDED" | "FAILED") {
  switch (status) {
    case "RELEASED_TO_PROVIDER":
      return "success";
    case "HELD_IN_ESCROW":
      return "warning";
    case "FAILED":
      return "danger";
    default:
      return "muted";
  }
}

function paymentLabel(status: "ORDER_CREATED" | "HELD_IN_ESCROW" | "RELEASED_TO_PROVIDER" | "REFUNDED" | "FAILED") {
  switch (status) {
    case "HELD_IN_ESCROW":
      return "Held in escrow";
    case "RELEASED_TO_PROVIDER":
      return "Released to provider";
    case "ORDER_CREATED":
      return "Order created";
    case "REFUNDED":
      return "Refunded";
    default:
      return "Payment failed";
  }
}

function formatFeeRate(platformFeeBps: number) {
  return `${(platformFeeBps / 100).toFixed(1)}%`;
}

function shortTokenId(value: string | null) {
  if (!value) {
    return "Pending";
  }

  if (value.length <= 14) {
    return value;
  }

  return `${value.slice(0, 8)}...${value.slice(-4)}`;
}

function shortHash(value: string | null) {
  if (!value) {
    return "Pending";
  }

  return `${value.slice(0, 10)}...${value.slice(-6)}`;
}

function ProviderFrame({ children }: { children: (context: DemoContext | null) => React.ReactNode }) {
  const { data: context } = useRealtimeResource<DemoContext>("/api/demo-context");
  return <PortalShell kind="provider" context={context}>{children(context)}</PortalShell>;
}

function useSelectedProvider(context: DemoContext | null) {
  return context?.session?.providerId ?? context?.defaultProviderId ?? "";
}

function getFallbackBiometrics() {
  return {
    sleepScore: 78,
    heartRate: 61,
    heartRateVariability: 58,
    exerciseScore: 74,
    screenTimeHours: 4.8,
    sleepHours: 7.4,
    focusScore: 76,
    focusLabel: "High Focus" as const,
    fatigueTrend: 0.1,
    recoveryTrend: 0.18,
    strainTrend: 0.12,
    updatedAt: new Date(0).toISOString(),
  };
}

function formatPressureLevel(value: number) {
  if (value >= 0.72) {
    return "High session pressure";
  }

  if (value >= 0.38) {
    return "Moderate workload";
  }

  return "Low workload";
}

function RequestCard({
  booking,
  actionLabel,
  onAction,
  disabled,
}: {
  booking: BookingModel;
  actionLabel: string;
  onAction: () => Promise<void>;
  disabled?: boolean;
}) {
  return (
    <Panel className="rounded-[28px] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="font-[var(--font-heading)] text-xl font-semibold text-white">{booking.seekerName}</div>
          <div className="mt-1 text-sm text-[var(--foreground-soft)]">{booking.serviceCategory}</div>
        </div>
        <Badge variant={bookingVariant(booking.status)}>{booking.status}</Badge>
      </div>
      <div className="mt-5 grid gap-3 text-sm text-[var(--foreground-soft)] md:grid-cols-3">
        <div>
          <div className="text-xs uppercase tracking-[0.16em]">Slot</div>
          <div className="mt-2 text-white">{formatSlot(booking.slotStart)}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.16em]">Token Block</div>
          <div className="mt-2 text-white">{booking.slotCount} token(s)</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.16em]">Est. Charge</div>
          <div className="mt-2 text-white">
            {formatCurrency(Math.round((booking.requestedRateCents / 4) * booking.slotCount))}
          </div>
        </div>
      </div>
      {booking.payment ? (
        <div className="mt-4 rounded-[20px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
              Escrow
            </div>
            <Badge variant={paymentVariant(booking.payment.status)}>
              {paymentLabel(booking.payment.status)}
            </Badge>
          </div>
          <div className="mt-3 grid gap-3 text-sm text-[var(--foreground-soft)] md:grid-cols-3">
            <div>
              <div className="text-xs uppercase tracking-[0.16em]">Held</div>
              <div className="mt-2 text-white">{formatCurrency(booking.payment.escrowHeldAmountCents)}</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.16em]">CronoX Fee</div>
              <div className="mt-2 text-white">
                {formatCurrency(booking.payment.platformFeeAmountCents)} ({formatFeeRate(booking.payment.platformFeeBps)})
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.16em]">Net Payout</div>
              <div className="mt-2 text-white">{formatCurrency(booking.payment.providerPayoutCents)}</div>
            </div>
          </div>
        </div>
      ) : null}
      <div className="mt-5">
        <button onClick={() => void onAction()} disabled={disabled} className={buttonVariants()}>
          {actionLabel}
        </button>
      </div>
    </Panel>
  );
}

function ProfileEditor({
  provider,
  onSaved,
}: {
  provider: ProviderDashboardModel;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: provider.name,
    title: provider.title,
    category: provider.category,
    expertiseTags: provider.expertiseTags.join(", "),
    availabilitySummary: provider.availabilitySummary,
    bio: provider.bio,
    baseRateRupees: String(Math.round(provider.baseRateCents / 100)),
  });
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setForm({
      name: provider.name,
      title: provider.title,
      category: provider.category,
      expertiseTags: provider.expertiseTags.join(", "),
      availabilitySummary: provider.availabilitySummary,
      bio: provider.bio,
      baseRateRupees: String(Math.round(provider.baseRateCents / 100)),
    });
  }, [provider]);

  async function handleSave() {
    setIsSaving(true);
    setMessage(null);
    try {
      await fetchJson(`/api/providers/${provider.id}/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          baseRateCents: Math.round((Number(form.baseRateRupees) || 0) * 100),
        }),
      });
      setMessage("Profile updated and future tokens repriced.");
      await onSaved();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update profile.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Panel className="rounded-[32px] p-7">
      <SectionTitle
        eyebrow="Profile Control"
        title="Tune your market positioning."
        description="Adjust your identity, category, tags, availability, bio, and base rate. CronoX immediately recalculates future token pricing against the latest focus context."
      />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        <Input
          value={form.category}
          onChange={(event) => setForm({ ...form, category: event.target.value })}
        />
        <Input
          type="number"
          value={form.baseRateRupees}
          onChange={(event) =>
            setForm({
              ...form,
              baseRateRupees: event.target.value || String(Math.round(provider.baseRateCents / 100)),
            })
          }
        />
        <Input
          value={form.expertiseTags}
          onChange={(event) => setForm({ ...form, expertiseTags: event.target.value })}
        />
        <Input
          value={form.availabilitySummary}
          onChange={(event) => setForm({ ...form, availabilitySummary: event.target.value })}
        />
      </div>
      <div className="mt-4">
        <Textarea value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} />
      </div>
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-[var(--foreground-soft)]">{message}</div>
        <button onClick={() => void handleSave()} disabled={isSaving} className={buttonVariants()}>
          {isSaving ? "Saving..." : "Save & Reprice"}
        </button>
      </div>
    </Panel>
  );
}

export function ProviderDashboardPage() {
  return <ProviderFrame>{(context) => <ProviderDashboardContent context={context} />}</ProviderFrame>;
}

function ProviderDashboardContent({ context }: { context: DemoContext | null }) {
  const providerId = useSelectedProvider(context);
  const { data: provider, refresh } = useRealtimeResource<ProviderDashboardModel>(
    providerId ? "/api/dashboard/provider" : null,
    [providerId],
  );
  const liveBiometrics = useLiveBiometrics({
    biometrics: provider?.biometrics ?? getFallbackBiometrics(),
    activeSessionCount: provider?.activeBookings.length ?? 0,
    intervalSeconds: context?.simulationIntervalSeconds ?? 60,
  });
  const escrowHeldCents = (provider?.pendingBookings ?? []).reduce(
    (sum, booking) => sum + (booking.payment?.escrowHeldAmountCents ?? 0),
    0,
  );
  const releasedPayoutCents = (provider?.completedBookings ?? []).reduce(
    (sum, booking) => sum + (booking.payment?.providerPayoutCents ?? 0),
    0,
  );

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Provider Control Plane"
        title={`${provider?.name ?? "Provider"} performance dashboard.`}
        description="Monitor live focus state, dynamic pricing, token inventory, booking pressure, and review-backed trust from a single premium command surface."
        action={<LiveIndicator label="Live pricing engine" />}
      />

      {provider ? (
        <>
          <div className="grid gap-4 md:grid-cols-5">
            <StatCard
              label="Current Rate"
              value={formatCurrency(provider.currentRateCents)}
              meta="Live hourly premium"
              trend={provider.rateTrend}
            />
            <StatCard
              label="Focus Score"
              value={String(liveBiometrics.focusScore)}
              meta={`${liveBiometrics.focusLabel} - live interpolated`}
            />
            <StatCard
              label="Active Tokens"
              value={String(provider.tokens.filter((token) => token.status === "ACTIVE").length)}
              meta="Open supply"
            />
            <StatCard
              label="Escrow Held"
              value={formatCurrency(escrowHeldCents)}
              meta="Pending release"
            />
            <StatCard
              label="Rating"
              value={provider.rating.toFixed(1)}
              meta={`${provider.totalSessions} sessions - settled ${formatCurrency(releasedPayoutCents)}`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
            <Panel className="rounded-[32px] p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <AvatarOrb initials={provider.profileImage} className="h-16 w-16 text-base" />
                  <div>
                    <div className="font-[var(--font-heading)] text-3xl font-semibold text-white">
                      {provider.name}
                    </div>
                    <div className="mt-2 text-[var(--foreground-soft)]">{provider.title}</div>
                  </div>
                </div>
                <FocusBadge
                  label={liveBiometrics.focusLabel}
                  score={liveBiometrics.focusScore}
                  animate
                />
              </div>
              <div className="mt-8">
                <RateTrendChart points={provider.rateHistory} />
              </div>
            </Panel>

            <Panel className="rounded-[32px] p-7">
              <SectionTitle
                eyebrow="Incoming Requests"
                title="The current booking queue."
                description="Pending demand shows up here the moment a seeker reserves your tokenized time."
              />
              <div className="mt-6 space-y-4">
                {provider.pendingBookings.length ? (
                  provider.pendingBookings.slice(0, 2).map((booking) => (
                    <RequestCard
                      key={booking.id}
                      booking={booking}
                      actionLabel="Open Request Queue"
                      onAction={async () => {
                        window.location.assign("/provider/requests");
                      }}
                    />
                  ))
                ) : (
                  <EmptyState
                    title="No pending requests"
                    description="When seekers reserve active tokens, requests will appear here in realtime."
                  />
                )}
              </div>
            </Panel>
          </div>

          <ChainActivityPanel
            title="Shadow-chain token activity."
            description="Every live token writes a simulated Base Sepolia-style ledger trail with mint, reserve, consume, and void events so the tokenization story feels concrete in demo mode."
            events={provider.chainActivity}
            emptyTitle="No ledger activity yet"
            emptyDescription="As new tokens are generated and booked, simulated on-chain events will appear here."
          />

          <ProfileEditor provider={provider} onSaved={refresh} />
        </>
      ) : (
        <Panel className="rounded-[28px] p-6 text-sm text-[var(--foreground-soft)]">
          Loading provider dashboard...
        </Panel>
      )}
    </div>
  );
}

export function ProviderBiometricsPage() {
  return <ProviderFrame>{(context) => <ProviderBiometricsContent context={context} />}</ProviderFrame>;
}

function ProviderBiometricsContent({ context }: { context: DemoContext | null }) {
  const providerId = useSelectedProvider(context);
  const { data: provider } = useRealtimeResource<ProviderDashboardModel>(
    providerId ? "/api/dashboard/provider" : null,
    [providerId],
  );
  const liveBiometrics = useLiveBiometrics({
    biometrics: provider?.biometrics ?? getFallbackBiometrics(),
    activeSessionCount: provider?.activeBookings.length ?? 0,
    intervalSeconds: context?.simulationIntervalSeconds ?? 60,
  });

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Biometrics & Focus"
        title="The performance substrate behind the rate."
        description="Metrics evolve on the demo cadence, drive a weighted focus score, and visibly reprice future tokens."
      />

      {provider ? (
        <>
          <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Sleep Score" value={String(liveBiometrics.sleepScore)} meta="Recovery" />
            <StatCard label="Heart Rate" value={`${liveBiometrics.liveHeartRate} bpm`} meta="Live pulse estimate" />
            <StatCard label="HRV" value={String(liveBiometrics.heartRateVariability)} meta="Variability" />
            <StatCard label="Exercise" value={String(liveBiometrics.exerciseScore)} meta="Movement score" />
            <StatCard label="Screen Time" value={`${liveBiometrics.screenTimeHours}h`} meta="Cognitive drag" />
            <StatCard label="Sleep Hours" value={`${liveBiometrics.sleepHours}h`} meta="Recovery depth" />
          </div>

          <Panel className="rounded-[28px] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-[var(--font-heading)] text-xl font-semibold text-white">
                  Continuous biometric interpolation
                </div>
                <div className="mt-2 text-sm text-[var(--foreground-soft)]">
                  Values pulse every second between server updates, then hard-sync on the next simulation cycle.
                </div>
              </div>
              <LiveIndicator label={`Live pulse ${Math.round(liveBiometrics.pulseStrength * 100)}%`} />
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <StatCard
                label="Session Pressure"
                value={`${Math.round(liveBiometrics.sessionPressure * 100)}%`}
                meta={formatPressureLevel(liveBiometrics.sessionPressure)}
              />
              <StatCard
                label="Last Server Sync"
                value={`${liveBiometrics.secondsSinceServerUpdate}s`}
                meta={`Refresh cadence ${context?.simulationIntervalSeconds ?? 60}s`}
              />
              <StatCard
                label="Active Load"
                value={String(provider.activeBookings.length)}
                meta={provider.activeBookings.length ? "Live sessions influencing drift" : "No active sessions"}
              />
            </div>
          </Panel>

          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <Panel className="rounded-[32px] p-7">
              <SectionTitle
                eyebrow="Focus Output"
                title={`${liveBiometrics.focusScore} - ${liveBiometrics.focusLabel}`}
                description="Higher recovery quality, steadier heart rate, stronger HRV, and lower excess screen time push the focus score upward."
              />
              <div className="mt-8">
                <FocusBreakdownChart biometrics={liveBiometrics} />
              </div>
            </Panel>

            <Panel className="rounded-[32px] p-7">
              <SectionTitle
                eyebrow="Interpretation"
                title="Readable by design."
                description="CronoX keeps the scoring logic understandable for an MVP so seekers can trust the signal and providers can see why the premium moved."
              />
              <div className="mt-8 grid gap-4">
                {[
                  "Sleep quality and sleep hours drive recovery readiness.",
                  "HRV and resting heart rate estimate calmness and cognitive stability.",
                  "Exercise score adds positive pressure when physical conditioning is strong.",
                  "Screen time applies a drag signal when digital fatigue rises.",
                  "Active sessions add immediate strain, so in-flight work can soften the next token price.",
                ].map((item) => (
                  <div key={item} className="rounded-[22px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-4 text-sm text-[var(--foreground-soft)]">
                    {item}
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </>
      ) : (
        <Panel className="rounded-[28px] p-6 text-sm text-[var(--foreground-soft)]">
          Loading biometrics...
        </Panel>
      )}
    </div>
  );
}

export function ProviderTokensPage() {
  return <ProviderFrame>{(context) => <ProviderTokensContent context={context} />}</ProviderFrame>;
}

function ProviderTokensContent({ context }: { context: DemoContext | null }) {
  const providerId = useSelectedProvider(context);
  const { data: provider } = useRealtimeResource<ProviderDashboardModel>(
    providerId ? "/api/dashboard/provider" : null,
    [providerId],
  );

  const grouped = useMemo(
    () => ({
      active: provider?.tokens.filter((token) => token.status === "ACTIVE") ?? [],
      booked: provider?.tokens.filter((token) => token.status === "BOOKED") ?? [],
      completed: provider?.tokens.filter((token) => token.status === "COMPLETED") ?? [],
    }),
    [provider],
  );
  const groups = [
    { label: "Active", items: grouped.active },
    { label: "Booked", items: grouped.booked },
    { label: "Completed", items: grouped.completed },
  ] as const;

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Token Inventory"
        title="Every future slot is a portable time asset."
        description="Active tokens float with pricing updates, booked tokens lock to a seeker request, and every slot now carries a blockchain-ready ERC-1155 projection."
      />
      {provider ? (
        <div className="grid gap-6 xl:grid-cols-3">
          {groups.map(({ label, items }) => (
            <Panel key={label} className="rounded-[32px] p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="font-[var(--font-heading)] text-2xl font-semibold text-white">{label}</div>
                <Badge variant={label === "Active" ? "accent" : label === "Booked" ? "warning" : "success"}>
                  {items.length}
                </Badge>
              </div>
              <div className="mt-6 space-y-3">
                {items.length ? (
                  items.map((token) => (
                    <div
                      key={token.id}
                      className="rounded-[22px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-4"
                    >
                      <div className="font-medium text-white">{formatSlot(token.slotStart)}</div>
                      <div className="mt-2 text-sm text-[var(--foreground-soft)]">
                        Focus {token.focusScoreSnapshot} · {formatCurrency(Math.round(token.currentRateCents / 4))}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge variant="muted">{token.blockchain.tokenStandard}</Badge>
                        <Badge variant={chainVariant(token.blockchain.chainStatus)}>
                          {token.blockchain.chainStatus}
                        </Badge>
                      </div>
                      <div className="mt-3 text-xs text-[var(--foreground-soft)]">
                        On-chain ID {shortTokenId(token.blockchain.onchainTokenId)}
                        {token.blockchain.metadataUri ? (
                          <>
                            {" "}·{" "}
                            <a
                              href={token.blockchain.metadataUri}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[var(--accent-cyan)] transition hover:text-white"
                            >
                              Metadata
                            </a>
                          </>
                        ) : null}
                      </div>
                      <div className="mt-2 text-xs text-[var(--foreground-soft)]">
                        Simulated Tx {shortHash(token.ledgerEvents[0]?.txHash ?? null)}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-[22px] border border-dashed border-white/10 bg-[rgba(11,16,29,0.52)] p-4 text-sm text-[var(--foreground-soft)]">
                    No {label.toLowerCase()} tokens right now.
                  </div>
                )}
              </div>
            </Panel>
          ))}
        </div>
      ) : (
        <Panel className="rounded-[28px] p-6 text-sm text-[var(--foreground-soft)]">Loading token inventory...</Panel>
      )}
    </div>
  );
}

export function ProviderRequestsPage() {
  return <ProviderFrame>{(context) => <ProviderRequestsContent context={context} />}</ProviderFrame>;
}

function ProviderRequestsContent({ context }: { context: DemoContext | null }) {
  const providerId = useSelectedProvider(context);
  const { data: provider, refresh } = useRealtimeResource<ProviderDashboardModel>(
    providerId ? "/api/dashboard/provider" : null,
    [providerId],
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  async function accept(bookingId: string) {
    setBusyId(bookingId);
    await fetchJson(`/api/bookings/${bookingId}/accept`, { method: "POST" });
    await refresh();
    setBusyId(null);
  }

  async function complete(bookingId: string) {
    setBusyId(bookingId);
    await fetchJson(`/api/bookings/${bookingId}/complete`, { method: "POST" });
    await refresh();
    setBusyId(null);
  }

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Booking Requests"
        title="Act on demand as it arrives."
        description="Requests appear the moment a seeker books a token block. Acceptance and completion synchronize instantly back to the seeker portal."
      />
      {provider ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel className="rounded-[32px] p-7">
            <div className="flex items-center justify-between gap-4">
              <div className="font-[var(--font-heading)] text-2xl font-semibold text-white">Pending</div>
              <Inbox className="h-5 w-5 text-[var(--accent-cyan)]" />
            </div>
            <div className="mt-6 space-y-4">
              {provider.pendingBookings.length ? (
                provider.pendingBookings.map((booking) => (
                  <RequestCard
                    key={booking.id}
                    booking={booking}
                    actionLabel={busyId === booking.id ? "Accepting..." : "Accept Booking"}
                    onAction={async () => accept(booking.id)}
                    disabled={busyId === booking.id}
                  />
                ))
              ) : (
                <EmptyState
                  title="Queue is clear"
                  description="New seeker requests will show up here as soon as they are created."
                />
              )}
            </div>
          </Panel>

          <Panel className="rounded-[32px] p-7">
            <div className="flex items-center justify-between gap-4">
              <div className="font-[var(--font-heading)] text-2xl font-semibold text-white">Accepted</div>
              <Sparkles className="h-5 w-5 text-[var(--accent-cyan)]" />
            </div>
            <div className="mt-6 space-y-4">
              {provider.activeBookings.length ? (
                provider.activeBookings.map((booking) => (
                  <RequestCard
                    key={booking.id}
                    booking={booking}
                    actionLabel={busyId === booking.id ? "Completing..." : "Complete Session"}
                    onAction={async () => complete(booking.id)}
                    disabled={busyId === booking.id}
                  />
                ))
              ) : (
                <EmptyState
                  title="Nothing in progress"
                  description="Accepted sessions will move here until completion."
                />
              )}
            </div>
          </Panel>
        </div>
      ) : (
        <Panel className="rounded-[28px] p-6 text-sm text-[var(--foreground-soft)]">Loading request queue...</Panel>
      )}
    </div>
  );
}

export function ProviderSessionsPage() {
  return <ProviderFrame>{(context) => <ProviderSessionsContent context={context} />}</ProviderFrame>;
}

function ProviderSessionsContent({ context }: { context: DemoContext | null }) {
  const providerId = useSelectedProvider(context);
  const { data: provider } = useRealtimeResource<ProviderDashboardModel>(
    providerId ? "/api/dashboard/provider" : null,
    [providerId],
  );

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Completed Sessions"
        title="Closed work, finalized revenue, persistent trust."
        description="Completed sessions become part of the provider operating history with charge details and review visibility."
      />
      {provider?.completedBookings.length ? (
        <div className="space-y-4">
          {provider.completedBookings.map((booking) => (
            <Panel key={booking.id} className="rounded-[30px] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="font-[var(--font-heading)] text-2xl font-semibold text-white">
                    {formatSlot(booking.slotStart)}
                  </div>
                  <div className="mt-2 text-sm text-[var(--foreground-soft)]">{booking.serviceCategory}</div>
                </div>
                <Badge variant="success">Completed</Badge>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                <StatCard label="Duration" value={`${booking.durationMinutes}m`} meta="Tokenized block" />
                <StatCard
                  label="Final Charge"
                  value={formatCurrency(booking.finalChargedAmountCents ?? 0)}
                  meta="Captured revenue"
                />
                <StatCard label="Review" value={booking.review ? `${booking.review.rating}/5` : "Pending"} meta="Seeker feedback" />
              </div>
              {booking.payment ? (
                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  <StatCard
                    label="Escrow Status"
                    value={paymentLabel(booking.payment.status)}
                    meta={booking.payment.gateway.replace("_", " ")}
                  />
                  <StatCard
                    label="CronoX Fee"
                    value={formatCurrency(booking.payment.platformFeeAmountCents)}
                    meta={formatFeeRate(booking.payment.platformFeeBps)}
                  />
                  <StatCard
                    label="Provider Payout"
                    value={formatCurrency(booking.payment.providerPayoutCents)}
                    meta="Released after completion"
                  />
                </div>
              ) : null}
            </Panel>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No completed sessions yet"
          description="Completed work will accumulate here with charges and review outcomes."
        />
      )}
    </div>
  );
}

export function ProviderAnalyticsPage() {
  return <ProviderFrame>{(context) => <ProviderAnalyticsContent context={context} />}</ProviderFrame>;
}

function ProviderAnalyticsContent({ context }: { context: DemoContext | null }) {
  const providerId = useSelectedProvider(context);
  const { data: provider } = useRealtimeResource<ProviderDashboardModel>(
    providerId ? "/api/dashboard/provider" : null,
    [providerId],
  );

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Reviews & Analytics"
        title="The trust layer behind premium pricing."
        description="Rate history, rating durability, and recent reviews give providers a compact view of how the market currently perceives them."
      />
      {provider ? (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard label="Rating" value={provider.rating.toFixed(1)} meta="Current trust score" />
            <StatCard label="Sessions" value={String(provider.totalSessions)} meta="Lifetime volume" />
            <StatCard
              label="Demand Index"
              value={provider.demandIndex.toFixed(2)}
              meta="Pricing influence"
            />
            <StatCard
              label="Open Queue"
              value={String(provider.pendingBookings.length)}
              meta={`${provider.activeBookings.length} active sessions`}
            />
          </div>
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <Panel className="rounded-[32px] p-7">
              <SectionTitle
                eyebrow="Rate Timeline"
                title="Recent valuation movement."
                description="A compact view of how focus score and pricing have shifted across the last refresh windows."
              />
              <div className="mt-8">
                <RateTrendChart points={provider.rateHistory} />
              </div>
            </Panel>
            <Panel className="rounded-[32px] p-7">
              <SectionTitle
                eyebrow="Recent Reviews"
                title="What seekers are saying."
                description="Fresh feedback becomes part of the provider reputation loop immediately after submission."
              />
              <div className="mt-8">
                {provider.reviews.length ? (
                  <ReviewList reviews={provider.reviews} />
                ) : (
                  <EmptyState
                    title="No review history yet"
                    description="Completed sessions with submitted reviews will show up here."
                  />
                )}
              </div>
            </Panel>
          </div>
        </>
      ) : (
        <Panel className="rounded-[28px] p-6 text-sm text-[var(--foreground-soft)]">Loading analytics...</Panel>
      )}
    </div>
  );
}
