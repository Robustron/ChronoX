"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, Bookmark, Star } from "lucide-react";
import { motion } from "framer-motion";
import type {
  BookingModel,
  DemoContext,
  ProviderCardModel,
  SeekerSummary,
  TimeTokenModel,
} from "@/types/domain";
import { useRealtimeResource } from "@/lib/use-realtime-resource";
import { fetchJson } from "@/lib/fetcher";
import { formatCurrency, formatSlot, timeAgo } from "@/lib/utils";
import { PortalShell } from "./portal-shell";
import { SectionTitle } from "../shared/section-title";
import { StatCard } from "../shared/stat-card";
import { FocusBadge } from "../shared/focus-badge";
import { LiveIndicator } from "../shared/live-indicator";
import { EmptyState } from "../shared/empty-state";
import { Panel } from "../ui/panel";
import { ProviderCard } from "../providers/provider-card";
import { buttonVariants } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { AvatarOrb } from "../shared/avatar-orb";
import { Textarea } from "../ui/textarea";
import { RateTrendChart } from "../charts/rate-trend-chart";
import { ReviewList } from "../providers/review-list";
import { ChainActivityPanel } from "../shared/chain-activity-panel";
import { useLiveBiometrics } from "@/lib/use-live-biometrics";

type ProviderDetail = ProviderCardModel & {
  tokens: TimeTokenModel[];
};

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

function computePlatformFeePreview(amountCents: number, feeBps = 250) {
  return Math.round((amountCents * feeBps) / 10_000);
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

function SeekerFrame({ children }: { children: (context: DemoContext | null) => React.ReactNode }) {
  const { data: context } = useRealtimeResource<DemoContext>("/api/demo-context");
  return <PortalShell kind="seeker" context={context}>{children(context)}</PortalShell>;
}

function DashboardCards({
  summary,
}: {
  summary: SeekerSummary;
}) {
  const escrowHeldCents = summary.activeBookings.reduce(
    (sum, booking) => sum + (booking.payment?.escrowHeldAmountCents ?? 0),
    0,
  );

  return (
    <div className="grid gap-4 md:grid-cols-5">
      <StatCard
        label="Active Bookings"
        value={String(summary.activeBookings.length)}
        meta="Pending, accepted, and in-flight work"
      />
      <StatCard
        label="Completed Sessions"
        value={String(summary.completedBookings.length)}
        meta="Charged and archived"
      />
      <StatCard
        label="Saved Providers"
        value={String(summary.savedProviderIds.length)}
        meta="High-trust experts on watch"
      />
      <StatCard
        label="Escrow Held"
        value={formatCurrency(escrowHeldCents)}
        meta="Funds protected until completion"
      />
      <StatCard
        label="Ledger Events"
        value={String(summary.chainActivity.length)}
        meta="Simulated chain history"
      />
    </div>
  );
}

function BookingCard({ booking }: { booking: BookingModel }) {
  return (
    <Panel className="rounded-[28px] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="font-[var(--font-heading)] text-xl font-semibold text-white">
            {booking.providerName}
          </div>
          <div className="mt-1 text-sm text-[var(--foreground-soft)]">{booking.providerTitle}</div>
        </div>
        <Badge variant={bookingVariant(booking.status)}>{booking.status}</Badge>
      </div>
      <div className="mt-5 grid gap-3 text-sm text-[var(--foreground-soft)] md:grid-cols-3">
        <div>
          <div className="text-xs uppercase tracking-[0.16em]">Scheduled</div>
          <div className="mt-2 text-white">{formatSlot(booking.slotStart)}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.16em]">Block</div>
          <div className="mt-2 text-white">{booking.slotCount} token(s)</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.16em]">Estimated</div>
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
              <div className="text-xs uppercase tracking-[0.16em]">Provider Payout</div>
              <div className="mt-2 text-white">{formatCurrency(booking.payment.providerPayoutCents)}</div>
            </div>
          </div>
        </div>
      ) : null}
      {booking.review ? (
        <div className="mt-4 rounded-[20px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-4 text-sm text-[var(--foreground-soft)]">
          &ldquo;{booking.review.text}&rdquo;
        </div>
      ) : null}
    </Panel>
  );
}

export function SeekerDashboardPage() {
  return <SeekerFrame>{(context) => <SeekerDashboardContent context={context} />}</SeekerFrame>;
}

function SeekerDashboardContent({ context }: { context: DemoContext | null }) {
  const { data: summary, isLoading } = useRealtimeResource<SeekerSummary>(
    context?.seekerId ? `/api/dashboard/seeker?seekerId=${context.seekerId}` : null,
    [context?.seekerId ?? ""],
  );
  const { data: providers } = useRealtimeResource<ProviderCardModel[]>("/api/marketplace");

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Seeker Command Center"
        title={`Welcome back, ${context?.seekerName ?? "Operator"}.`}
        description="Track active engagements, monitor premium supply, and move directly into the live marketplace when you need high-cognitive support."
        action={<LiveIndicator label="Shared realtime state" />}
      />

      {summary ? <DashboardCards summary={summary} /> : null}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Panel className="rounded-[32px] p-7">
          <SectionTitle
            eyebrow="Active Work"
            title="Everything currently in motion."
            description="Pending requests and accepted sessions stay synchronized with provider actions."
          />
          <div className="mt-6 space-y-4">
            {isLoading ? (
              <Panel className="rounded-[24px] border-white/10 bg-[rgba(11,16,29,0.72)] p-5 text-sm text-[var(--foreground-soft)]">
                Loading live booking status...
              </Panel>
            ) : summary?.activeBookings.length ? (
              summary.activeBookings.slice(0, 3).map((booking) => (
                <BookingCard key={booking.id} booking={booking} />
              ))
            ) : (
              <EmptyState
                title="No active bookings"
                description="Open the marketplace to reserve your first premium time token."
                action={
                  <Link href="/seeker/marketplace" className={buttonVariants()}>
                    Browse Providers
                  </Link>
                }
              />
            )}
          </div>
        </Panel>

        <Panel className="rounded-[32px] p-7">
          <SectionTitle
            eyebrow="Saved Experts"
            title="Curated provider watchlist."
            description="Providers you are likely to book again, kept close to the edge of action."
          />
          <div className="mt-6 space-y-4">
            {(providers ?? [])
              .filter((provider) => summary?.savedProviderIds.includes(provider.id))
              .slice(0, 3)
              .map((provider) => (
                <div
                  key={provider.id}
                  className="rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-4"
                >
                  <div className="flex items-center gap-4">
                    <AvatarOrb initials={provider.profileImage} />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-white">{provider.name}</div>
                      <div className="text-sm text-[var(--foreground-soft)]">{provider.title}</div>
                    </div>
                    <Bookmark className="h-4 w-4 text-[var(--accent-cyan)]" />
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-4">
                    <FocusBadge
                      label={provider.biometrics.focusLabel}
                      score={provider.biometrics.focusScore}
                    />
                    <Link
                      href={`/seeker/providers/${provider.id}`}
                      className={buttonVariants({ variant: "secondary", size: "sm" })}
                    >
                      Open
                    </Link>
                  </div>
                </div>
              ))}
          </div>
        </Panel>
      </div>

      {summary ? (
        <ChainActivityPanel
          title="Shadow-chain booking ledger."
          description="CronoX simulates mint, reserve, and consume events for every booked slot so the tokenization layer is visible and demo-friendly without requiring a live wallet."
          events={summary.chainActivity}
          emptyTitle="No ledger events yet"
          emptyDescription="Once you reserve a token, the simulated blockchain trail will appear here."
        />
      ) : null}

      <div className="space-y-6">
        <SectionTitle
          eyebrow="Marketplace Pulse"
          title="Top providers right now."
          description="Sorted by live confidence and priced on the current operating state."
          action={
            <Link href="/seeker/marketplace" className={buttonVariants({ variant: "secondary" })}>
              Open Marketplace
            </Link>
          }
        />
        <div className="grid gap-6 xl:grid-cols-3">
          {(providers ?? []).slice(0, 3).map((provider) => (
            <ProviderCard
              key={provider.id}
              provider={provider}
              detailHref={`/seeker/providers/${provider.id}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SeekerMarketplacePage() {
  return <SeekerFrame>{(context) => <MarketplaceContent context={context} />}</SeekerFrame>;
}

function MarketplaceContent({ context }: { context: DemoContext | null }) {
  const { data: providers, isLoading } = useRealtimeResource<ProviderCardModel[]>("/api/marketplace");
  const [search, setSearch] = useState("");
  const [focusFilter, setFocusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [priceCapFilter, setPriceCapFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("best-match");
  const deferredSearch = useDeferredValue(search);

  const filteredProviders = useMemo(() => {
    const searchValue = deferredSearch.trim().toLowerCase();
    const results = (providers ?? []).filter((provider) => {
      const matchesSearch =
        !searchValue ||
        provider.name.toLowerCase().includes(searchValue) ||
        provider.title.toLowerCase().includes(searchValue) ||
        provider.category.toLowerCase().includes(searchValue);
      const matchesFocus =
        focusFilter === "ALL" || provider.biometrics.focusLabel === focusFilter;
      const matchesCategory =
        categoryFilter === "ALL" || provider.category === categoryFilter;
      const matchesRating =
        ratingFilter === "ALL" || provider.rating >= Number(ratingFilter);
      const matchesPrice =
        priceCapFilter === "ALL" || provider.currentRateCents <= Number(priceCapFilter) * 100;
      return matchesSearch && matchesFocus && matchesCategory && matchesRating && matchesPrice;
    });

    return results.sort((left, right) => {
      switch (sortBy) {
        case "highest-focus":
          return right.biometrics.focusScore - left.biometrics.focusScore;
        case "highest-rated":
          return right.rating - left.rating;
        case "lowest-price":
          return left.currentRateCents - right.currentRateCents;
        case "highest-price":
          return right.currentRateCents - left.currentRateCents;
        default:
          return (
            right.rating * 10 +
            right.biometrics.focusScore / 10 -
            (left.rating * 10 + left.biometrics.focusScore / 10)
          );
      }
    });
  }, [categoryFilter, deferredSearch, focusFilter, priceCapFilter, providers, ratingFilter, sortBy]);

  const categories = Array.from(new Set((providers ?? []).map((provider) => provider.category)));

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Marketplace"
        title={`Live premium supply for ${context?.seekerName ?? "you"}.`}
        description="Filter by role, category, focus state, or price signal and move directly into tokenized booking."
      />

      <Panel className="rounded-[32px] p-6">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.45fr_0.45fr_0.4fr_0.4fr_0.5fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-[var(--foreground-soft)]" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by provider, title, or category"
              className="pl-11"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="h-11 rounded-2xl border border-white/10 bg-[rgba(8,12,23,0.92)] px-4 text-sm text-white outline-none"
          >
            <option value="ALL">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <select
            value={focusFilter}
            onChange={(event) => setFocusFilter(event.target.value)}
            className="h-11 rounded-2xl border border-white/10 bg-[rgba(8,12,23,0.92)] px-4 text-sm text-white outline-none"
          >
            <option value="ALL">All focus states</option>
            <option value="Low Focus">Low Focus</option>
            <option value="Stable">Stable</option>
            <option value="High Focus">High Focus</option>
            <option value="Peak Flow">Peak Flow</option>
          </select>
          <select
            value={ratingFilter}
            onChange={(event) => setRatingFilter(event.target.value)}
            className="h-11 rounded-2xl border border-white/10 bg-[rgba(8,12,23,0.92)] px-4 text-sm text-white outline-none"
          >
            <option value="ALL">Any rating</option>
            <option value="4.9">4.9+</option>
            <option value="4.8">4.8+</option>
            <option value="4.7">4.7+</option>
          </select>
          <select
            value={priceCapFilter}
            onChange={(event) => setPriceCapFilter(event.target.value)}
            className="h-11 rounded-2xl border border-white/10 bg-[rgba(8,12,23,0.92)] px-4 text-sm text-white outline-none"
          >
            <option value="ALL">Any price</option>
            <option value="15000">Up to Rs. 15,000/hr</option>
            <option value="25000">Up to Rs. 25,000/hr</option>
            <option value="40000">Up to Rs. 40,000/hr</option>
          </select>
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="h-11 rounded-2xl border border-white/10 bg-[rgba(8,12,23,0.92)] px-4 text-sm text-white outline-none"
          >
            <option value="best-match">Best match</option>
            <option value="highest-focus">Highest focus</option>
            <option value="highest-rated">Highest rated</option>
            <option value="lowest-price">Lowest price</option>
            <option value="highest-price">Highest price</option>
          </select>
        </div>
        <div className="mt-4 text-sm text-[var(--foreground-soft)]">
          {filteredProviders.length} provider{filteredProviders.length === 1 ? "" : "s"} match the current filters.
        </div>
      </Panel>

      {isLoading ? (
        <Panel className="rounded-[28px] p-6 text-sm text-[var(--foreground-soft)]">
          Loading live marketplace providers...
        </Panel>
      ) : (
        <>
          {filteredProviders.length ? (
            <div className="grid gap-6 xl:grid-cols-2">
              {filteredProviders.map((provider) => (
                <ProviderCard
                  key={provider.id}
                  provider={provider}
                  detailHref={`/seeker/providers/${provider.id}`}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No providers match these filters"
              description="Widen the price, focus, or rating constraints to reopen the premium supply pool."
              action={
                <button
                  onClick={() => {
                    setSearch("");
                    setFocusFilter("ALL");
                    setCategoryFilter("ALL");
                    setRatingFilter("ALL");
                    setPriceCapFilter("ALL");
                    setSortBy("best-match");
                  }}
                  className={buttonVariants()}
                >
                  Reset Filters
                </button>
              }
            />
          )}
        </>
      )}
    </div>
  );
}

export function SeekerProviderDetailPage({ providerId }: { providerId: string }) {
  return <SeekerFrame>{(context) => <ProviderDetailContent context={context} providerId={providerId} />}</SeekerFrame>;
}

function ProviderDetailContent({
  context,
  providerId,
}: {
  context: DemoContext | null;
  providerId: string;
}) {
  const router = useRouter();
  const { data: provider, refresh } = useRealtimeResource<ProviderDetail>(
    `/api/providers/${providerId}`,
    [providerId],
  );
  const liveBiometrics = useLiveBiometrics({
    biometrics: provider?.biometrics ?? getFallbackBiometrics(),
    activeSessionCount: 0,
    intervalSeconds: context?.simulationIntervalSeconds ?? 60,
  });
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);

  const activeTokens = provider?.tokens.filter((token) => token.status === "ACTIVE") ?? [];
  const selectedTokenModels = activeTokens.filter((token) => selectedTokens.includes(token.id));
  const estimatedTokenTotal = selectedTokenModels.reduce(
    (sum, token) => sum + Math.round(token.currentRateCents / 4),
    0,
  );
  const estimatedPlatformFee = computePlatformFeePreview(estimatedTokenTotal);
  const estimatedProviderPayout = Math.max(0, estimatedTokenTotal - estimatedPlatformFee);

  function toggleToken(tokenId: string) {
    setBookingError(null);
    setSelectedTokens((current) => {
      if (current.includes(tokenId)) {
        return current.filter((currentTokenId) => currentTokenId !== tokenId);
      }

      return [tokenId];
    });
  }

  async function handleBooking() {
    if (!context?.seekerId || !provider || selectedTokens.length === 0) {
      return;
    }

    setIsBooking(true);
    setBookingError(null);

    try {
      const booking = await fetchJson<{ id: string }>("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          seekerId: context.seekerId,
          providerId: provider.id,
          tokenIds: selectedTokens,
        }),
      });
      startTransition(() => {
        router.push(`/seeker/confirmation/${booking.id}`);
      });
    } catch (error) {
      setBookingError(error instanceof Error ? error.message : "Unable to place booking.");
      await refresh();
    } finally {
      setIsBooking(false);
    }
  }

  return (
    <div className="vertical-slider-container">
      {provider ? (
        <>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            viewport={{ margin: "-10%" }}
            className="vertical-slide-item"
          >
            <Panel className="rounded-[34px] p-8 max-w-5xl mx-auto w-full">
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="flex items-center gap-4">
                  <AvatarOrb initials={provider.profileImage} className="h-16 w-16 text-base" />
                  <div>
                    <div className="font-[var(--font-heading)] text-4xl font-semibold text-white">
                      {provider.name}
                    </div>
                    <div className="mt-2 text-lg text-[var(--foreground-soft)]">{provider.title}</div>
                  </div>
                </div>
                <div className="space-y-3 text-right">
                  <FocusBadge
                    label={liveBiometrics.focusLabel}
                    score={liveBiometrics.focusScore}
                    animate
                  />
                  <div className="text-sm text-[var(--foreground-soft)]">{provider.category}</div>
                  <div className="text-xs uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
                    Live pulse - synced {liveBiometrics.secondsSinceServerUpdate}s ago
                  </div>
                </div>
              </div>

              <p className="mt-8 max-w-3xl text-base leading-8 text-[var(--foreground-soft)]">
                {provider.bio}
              </p>

              <div className="mt-8 flex flex-wrap gap-2">
                {provider.expertiseTags.map((tag) => (
                  <div key={tag} className="rounded-full border border-white/10 px-3 py-2 text-sm text-[var(--foreground-soft)]">
                    {tag}
                  </div>
                ))}
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-3">
                <StatCard
                  label="Live Rate"
                  value={formatCurrency(provider.currentRateCents)}
                  meta={`${provider.activeTokenCount} active tokens`}
                  trend={provider.rateTrend}
                />
                <StatCard
                  label="Rating"
                  value={provider.rating.toFixed(1)}
                  meta={`${provider.totalSessions} sessions completed`}
                />
                <StatCard
                  label="Availability"
                  value={provider.availabilitySummary}
                  meta={`Updated ${timeAgo(provider.biometrics.updatedAt)}`}
                />
              </div>
            </Panel>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            viewport={{ margin: "-10%" }}
            className="vertical-slide-item"
          >
            <Panel className="rounded-[34px] p-8 max-w-5xl mx-auto w-full">
              <SectionTitle
                eyebrow="Available Tokens"
                title="Reserve the next live 15-minute block."
                description="CronoX prices only the next token on the provider's current focus state. After the work is completed, the next block is regenerated from the updated biometric state."
              />
              <div className="mt-8 grid gap-3">
                {activeTokens.map((token) => {
                  const selected = selectedTokens.includes(token.id);
                  return (
                    <button
                      key={token.id}
                      onClick={() => toggleToken(token.id)}
                      className={`rounded-[24px] border px-5 py-4 text-left transition ${
                        selected
                          ? "border-[rgba(123,228,255,0.36)] bg-[rgba(123,228,255,0.12)]"
                          : "border-white/10 bg-[rgba(11,16,29,0.72)] hover:border-[rgba(123,228,255,0.22)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="font-medium text-white">{formatSlot(token.slotStart)}</div>
                          <div className="mt-1 text-sm text-[var(--foreground-soft)]">
                            {token.durationMinutes} minutes - Focus {token.focusScoreSnapshot}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-[var(--font-heading)] text-xl font-semibold text-white">
                            {formatCurrency(Math.round(token.currentRateCents / 4))}
                          </div>
                          <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                            token price
                          </div>
                        </div>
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
                            {" "} - {" "}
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
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1 text-sm text-[var(--foreground-soft)]">
                  <div>{selectedTokens.length} live token selected</div>
                  <div>Estimated charge: {formatCurrency(estimatedTokenTotal)}</div>
                  <div>
                    Escrow hold: {formatCurrency(estimatedTokenTotal)} - CronoX fee {formatCurrency(estimatedPlatformFee)} ({formatFeeRate(250)}) - provider payout {formatCurrency(estimatedProviderPayout)}
                  </div>
                </div>
                <button
                  onClick={() => void handleBooking()}
                  disabled={selectedTokens.length === 0 || isBooking}
                  className={buttonVariants()}
                >
                  {isBooking ? "Booking..." : "Confirm Booking"}
                </button>
              </div>
              {bookingError ? (
                <div className="mt-4 text-sm text-[var(--danger)]">{bookingError}</div>
              ) : null}
            </Panel>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -60 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            viewport={{ margin: "-10%" }}
            className="vertical-slide-item"
          >
            <Panel className="rounded-[34px] p-8 max-w-5xl mx-auto w-full">
              <SectionTitle
                eyebrow="Rate History"
                title="How today's premium moved."
                description={`Current focus is reading ${liveBiometrics.focusScore} with a ${liveBiometrics.focusLabel.toLowerCase()} posture between server syncs.`}
              />
              <div className="mt-8">
                <RateTrendChart points={provider.rateHistory} />
              </div>
            </Panel>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            viewport={{ margin: "-10%" }}
            className="vertical-slide-item"
          >
            <Panel className="rounded-[34px] p-8 max-w-5xl mx-auto w-full">
              <SectionTitle
                eyebrow="Reviews"
                title="Recent trust signals."
                description="Feedback feeds back into the provider's trust posture after completion."
              />
              <div className="mt-8">
                {provider.reviews.length ? (
                  <ReviewList reviews={provider.reviews} />
                ) : (
                  <EmptyState
                    title="No reviews yet"
                    description="This provider is ready for a fresh trust trail."
                  />
                )}
              </div>
            </Panel>
          </motion.div>
        </>
      ) : (
        <div className="vertical-slide-item">
          <Panel className="rounded-[28px] p-6 text-sm text-[var(--foreground-soft)] max-w-5xl mx-auto w-full">
            Loading provider detail...
          </Panel>
        </div>
      )}
    </div>
  );
}

export function SeekerConfirmationPage({ bookingId }: { bookingId: string }) {
  return <SeekerFrame>{(context) => <ConfirmationContent context={context} bookingId={bookingId} />}</SeekerFrame>;
}

function ConfirmationContent({
  context,
  bookingId,
}: {
  context: DemoContext | null;
  bookingId: string;
}) {
  const { data: summary } = useRealtimeResource<SeekerSummary>(
    context?.seekerId ? `/api/dashboard/seeker?seekerId=${context.seekerId}` : null,
    [context?.seekerId ?? ""],
  );
  const booking =
    summary?.activeBookings.find((item) => item.id === bookingId) ??
    summary?.completedBookings.find((item) => item.id === bookingId);

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Booking Confirmed"
        title="Your request is now live in the provider portal."
        description="CronoX has reserved the token block, synchronized the booking request, and started the shared status thread."
      />
      {booking ? (
        <Panel className="rounded-[34px] p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-[var(--font-heading)] text-3xl font-semibold text-white">
                {booking.providerName}
              </div>
              <div className="mt-2 text-[var(--foreground-soft)]">{booking.providerTitle}</div>
            </div>
            <Badge variant={bookingVariant(booking.status)}>{booking.status}</Badge>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            <StatCard label="Scheduled" value={formatSlot(booking.slotStart)} meta="Start time" />
            <StatCard label="Duration" value={`${booking.durationMinutes}m`} meta="Tokenized block" />
            <StatCard
              label="Estimated"
              value={formatCurrency(Math.round((booking.requestedRateCents / 4) * booking.slotCount))}
              meta="Pre-completion estimate"
            />
            <StatCard label="Status" value={booking.status} meta="Mirrored in provider queue" />
          </div>
          {booking.payment ? (
            <div className="mt-6 rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="font-medium text-white">Escrow protection</div>
                <Badge variant={paymentVariant(booking.payment.status)}>
                  {paymentLabel(booking.payment.status)}
                </Badge>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <StatCard
                  label="Held In Escrow"
                  value={formatCurrency(booking.payment.escrowHeldAmountCents)}
                  meta="Protected until completion"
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
            </div>
          ) : null}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/seeker/active" className={buttonVariants()}>
              Track Active Booking
            </Link>
            <Link href="/seeker/marketplace" className={buttonVariants({ variant: "secondary" })}>
              Browse More Providers
            </Link>
          </div>
        </Panel>
      ) : (
        <Panel className="rounded-[28px] p-6 text-sm text-[var(--foreground-soft)]">
          Syncing booking details...
        </Panel>
      )}
    </div>
  );
}

export function SeekerActivePage() {
  return <SeekerFrame>{(context) => <ActiveBookingsContent context={context} />}</SeekerFrame>;
}

function ActiveBookingsContent({ context }: { context: DemoContext | null }) {
  const { data: summary } = useRealtimeResource<SeekerSummary>(
    context?.seekerId ? `/api/dashboard/seeker?seekerId=${context.seekerId}` : null,
    [context?.seekerId ?? ""],
  );

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="Active Bookings"
        title="Live booking state across your current engagements."
        description="Provider acceptance and completion flow into this surface automatically."
      />
      {summary?.activeBookings.length ? (
        <div className="space-y-4">
          {summary.activeBookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Nothing active right now"
          description="Once you request a provider, status updates will appear here in realtime."
          action={
            <Link href="/seeker/marketplace" className={buttonVariants()}>
              Explore Marketplace
            </Link>
          }
        />
      )}
    </div>
  );
}

export function SeekerHistoryPage() {
  return <SeekerFrame>{(context) => <HistoryContent context={context} />}</SeekerFrame>;
}

function HistoryContent({ context }: { context: DemoContext | null }) {
  const { data: summary, refresh } = useRealtimeResource<SeekerSummary>(
    context?.seekerId ? `/api/dashboard/seeker?seekerId=${context.seekerId}` : null,
    [context?.seekerId ?? ""],
  );
  const [pendingReviewId, setPendingReviewId] = useState<string | null>(null);
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, string>>({});
  const [reviewRatings, setReviewRatings] = useState<Record<string, number>>({});

  async function submitReview(bookingId: string) {
    setPendingReviewId(bookingId);
    try {
      await fetchJson(`/api/bookings/${bookingId}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rating: reviewRatings[bookingId] ?? 5,
          text:
            reviewDrafts[bookingId] ??
            "Excellent strategic clarity, strong trust signal, and premium use of time.",
        }),
      });
      await refresh();
    } finally {
      setPendingReviewId(null);
    }
  }

  return (
    <div className="space-y-8">
      <SectionTitle
        eyebrow="History & Reviews"
        title="Completed work and the trust trail it created."
        description="Submit reviews after completion and let them feed back into provider reputation."
      />
      {summary?.completedBookings.length ? (
        <div className="space-y-6">
          {summary.completedBookings.map((booking) => (
            <Panel key={booking.id} className="rounded-[32px] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="font-[var(--font-heading)] text-2xl font-semibold text-white">
                    {booking.providerName}
                  </div>
                  <div className="mt-2 text-sm text-[var(--foreground-soft)]">{booking.providerTitle}</div>
                </div>
                <div className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-sm text-white">
                  <Star className="h-4 w-4 fill-[#f6c177] text-[#f6c177]" />
                  {booking.review?.rating ?? "Pending"}
                </div>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                <StatCard
                  label="Completed"
                  value={formatSlot(booking.completedAt ?? booking.slotEnd)}
                  meta="Finalized session"
                />
                <StatCard
                  label="Final Charge"
                  value={formatCurrency(booking.finalChargedAmountCents ?? 0)}
                  meta="Captured after completion"
                />
                <StatCard label="Token Block" value={`${booking.slotCount} token(s)`} meta={booking.serviceCategory} />
              </div>
              {booking.payment ? (
                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  <StatCard
                    label="Escrow Status"
                    value={paymentLabel(booking.payment.status)}
                    meta={`Gateway ${booking.payment.gateway.replace("_", " ")}`}
                  />
                  <StatCard
                    label="CronoX Fee"
                    value={formatCurrency(booking.payment.platformFeeAmountCents)}
                    meta={formatFeeRate(booking.payment.platformFeeBps)}
                  />
                  <StatCard
                    label="Provider Payout"
                    value={formatCurrency(booking.payment.providerPayoutCents)}
                    meta="Net settlement"
                  />
                </div>
              ) : null}
              {booking.review ? (
                <div className="mt-6 rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-5 text-sm text-[var(--foreground-soft)]">
                  &ldquo;{booking.review.text}&rdquo;
                </div>
              ) : (
                <div className="mt-6 space-y-4 rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-5">
                  <div className="text-sm font-medium text-white">Leave a review</div>
                  <select
                    value={reviewRatings[booking.id] ?? 5}
                    onChange={(event) =>
                      setReviewRatings((current) => ({
                        ...current,
                        [booking.id]: Number(event.target.value),
                      }))
                    }
                    className="h-11 rounded-2xl border border-white/10 bg-[rgba(8,12,23,0.92)] px-4 text-sm text-white outline-none"
                  >
                    {[5, 4, 3, 2, 1].map((rating) => (
                      <option key={rating} value={rating}>
                        {rating} star{rating === 1 ? "" : "s"}
                      </option>
                    ))}
                  </select>
                  <Textarea
                    value={reviewDrafts[booking.id] ?? ""}
                    onChange={(event) =>
                      setReviewDrafts((current) => ({
                        ...current,
                        [booking.id]: event.target.value,
                      }))
                    }
                    placeholder="Describe the clarity, value, and trust quality of this session."
                  />
                  <button
                    onClick={() => void submitReview(booking.id)}
                    disabled={pendingReviewId === booking.id}
                    className={buttonVariants()}
                  >
                    {pendingReviewId === booking.id ? "Submitting..." : "Submit Review"}
                  </button>
                </div>
              )}
            </Panel>
          ))}

          <ChainActivityPanel
            title="Settlement and consumption trail."
            description="Completed sessions leave behind a simulated on-chain path so the reviewer can see how each token would be consumed in a real blockchain-backed version."
            events={summary.chainActivity}
            emptyTitle="No completed token events yet"
            emptyDescription="Once bookings are finalized, reserve and consume events will accumulate here."
          />
        </div>
      ) : (
        <EmptyState
          title="No completed sessions yet"
          description="Completed bookings and reviews will accumulate here as your marketplace activity grows."
        />
      )}
    </div>
  );
}
