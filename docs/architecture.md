# CronoX Architecture

## 1. System Architecture Overview

CronoX is a single Next.js application with three cohesive surfaces:

- Marketing website
- Seeker portal
- Provider portal

The UI reads from a shared Prisma-backed data model and subscribes to Socket.io realtime messages emitted by a server-side biometric simulator and booking lifecycle actions.

Core runtime layers:

- `Next.js App Router` for pages and API handlers
- `Prisma + SQLite` for demo persistence and easy local setup
- `Custom Node server` in `server.ts` for Next + Socket.io on one process
- `Biometric scheduler` for timed provider metric mutation and repricing
- `Realtime event contracts` so both portals react to the same state changes

## 2. Folder Structure

```text
chronox-final/
├─ docs/
│  └─ architecture.md
├─ prisma/
│  ├─ schema.prisma
│  └─ seed.ts
├─ server.ts
├─ src/
│  ├─ app/
│  │  ├─ api/
│  │  ├─ how-it-works/
│  │  ├─ provider/
│  │  ├─ providers/
│  │  ├─ seeker/
│  │  ├─ seekers/
│  │  └─ page.tsx
│  ├─ components/
│  │  ├─ charts/
│  │  ├─ portal/
│  │  ├─ providers/
│  │  ├─ shared/
│  │  └─ ui/
│  ├─ lib/
│  │  ├─ demo-config.ts
│  │  ├─ fetcher.ts
│  │  ├─ prisma.ts
│  │  ├─ socket-client.ts
│  │  ├─ use-realtime-resource.ts
│  │  └─ utils.ts
│  ├─ server/
│  │  ├─ actions.ts
│  │  ├─ biometric-scheduler.ts
│  │  ├─ biometric-simulator.ts
│  │  ├─ bootstrap.ts
│  │  ├─ demo-data.ts
│  │  ├─ event-definitions.ts
│  │  ├─ focus.ts
│  │  ├─ pricing.ts
│  │  ├─ queries.ts
│  │  ├─ realtime.ts
│  │  ├─ seed-service.ts
│  │  └─ tokens.ts
│  └─ types/
│     └─ domain.ts
```

## 3. Database / Schema Design

Primary models in [`prisma/schema.prisma`](../prisma/schema.prisma):

- `Provider`
  - identity, category, expertise, bio
  - base rate, current rate, previous rate
  - demand and reputation multipliers
- `ProviderBiometric`
  - live metrics
  - stored baseline profile
  - persistent mutation state: `fatigueTrend`, `recoveryTrend`, `strainTrend`
  - focus score and label
- `Seeker`
  - profile, bookings, reviews, saved providers
- `TimeToken`
  - provider, slot start/end, focus snapshot, rate snapshot, token lifecycle status
- `Booking`
  - seeker/provider linkage, time block, requested rate, final charge, status timestamps
- `Review`
  - booking-bound feedback that flows into provider trust
- `RateSnapshot`
  - compact pricing history for charts and trend analysis

## 4. Component Map

Marketing surface:

- `src/app/page.tsx`
- `src/app/how-it-works/page.tsx`
- `src/app/providers/page.tsx`
- `src/app/seekers/page.tsx`

Shared UI:

- `src/components/ui/*`
- `src/components/shared/*`
- `src/components/charts/*`

Portal composition:

- `src/components/portal/portal-shell.tsx`
- `src/components/portal/seeker-pages.tsx`
- `src/components/portal/provider-pages.tsx`

Provider presentation:

- `src/components/providers/provider-card.tsx`
- `src/components/providers/review-list.tsx`

## 5. Realtime Event Map

Typed event payloads live in [`src/server/event-definitions.ts`](../src/server/event-definitions.ts).

Current events:

- `provider.biometric.updated`
- `provider.rate.updated`
- `provider.tokens.updated`
- `simulator.tick.completed`
- `booking.requested`
- `booking.accepted`
- `booking.completed`
- `provider.profile.updated`
- `review.created`

Realtime transport:

- `Socket.io` server is attached in [`server.ts`](../server.ts)
- messages are emitted through [`src/server/realtime.ts`](../src/server/realtime.ts)
- client resources auto-refresh through [`src/lib/use-realtime-resource.ts`](../src/lib/use-realtime-resource.ts)

## 6. Focus Score Algorithm

Score code lives in [`src/server/focus.ts`](../src/server/focus.ts).

Weighted inputs:

- Sleep score: `24%`
- HRV normalization: `22%`
- Heart rate normalization: `16%`
- Exercise score: `14%`
- Screen time normalization: `12%`
- Sleep hours normalization: `12%`

Labels:

- `< 45`: `Low Focus`
- `45-66`: `Stable`
- `67-83`: `High Focus`
- `84+`: `Peak Flow`

## 7. Biometric Simulation Engine

Simulator code:

- [`src/server/biometric-simulator.ts`](../src/server/biometric-simulator.ts)
- [`src/server/biometric-scheduler.ts`](../src/server/biometric-scheduler.ts)

What it does:

- assigns each provider a stored baseline profile
- persists cross-cycle trend state
- mutates metrics on a fixed scheduler
- produces correlated changes instead of pure noise
- recomputes focus score and dynamic rate
- updates future active tokens
- emits typed realtime socket messages

Example ranges:

- Sleep score: `62-97`
- Heart rate: `52-82 bpm`
- HRV: `34-92`
- Exercise score: `45-96`
- Screen time: `3.2-9.5 hours`
- Sleep hours: `5.9-8.9 hours`

Correlation logic:

- higher fatigue pressure tends to increase screen time and heart rate
- recovery momentum tends to improve sleep score, sleep hours, HRV, and exercise score
- strain momentum pushes heart rate up while pulling HRV down
- all metrics drift back toward provider-specific baselines over time

Scheduler behavior:

- production mode: `900s` cadence
- demo mode: `30s` or `60s` cadence
- current default is configured in [`src/lib/demo-config.ts`](../src/lib/demo-config.ts)

## 8. Dynamic Pricing

Pricing code lives in [`src/server/pricing.ts`](../src/server/pricing.ts).

Formula:

```ts
dynamicRate = baseRate * focusMultiplier * demandMultiplier * reputationMultiplier
```

MVP intent:

- focus controls the strongest live movement
- demand and reputation keep the marketplace premium and believable
- rate snapshots are stored for charting and delta display

## 9. Booking Lifecycle

Mutation code lives in [`src/server/actions.ts`](../src/server/actions.ts).

Lifecycle:

1. seeker selects active token(s)
2. `POST /api/bookings` creates a pending booking and locks tokens to `BOOKED`
3. provider accepts via `POST /api/bookings/[bookingId]/accept`
4. provider completes via `POST /api/bookings/[bookingId]/complete`
5. seeker submits review via `POST /api/bookings/[bookingId]/review`
6. review updates provider trust and appears in both history surfaces

## 10. Seed Data

Seed entrypoints:

- [`prisma/seed.ts`](../prisma/seed.ts)
- [`src/server/seed-service.ts`](../src/server/seed-service.ts)
- [`src/server/demo-data.ts`](../src/server/demo-data.ts)

Sample providers included:

- AI System Architect
- Corporate Lawyer
- Product Strategist
- Research Consultant
- Startup Advisor

## 11. Setup Instructions

```bash
npm install
npm run db:generate
npx prisma db push
npm run db:seed
npm run dev
```

Demo interval examples:

```bash
CRONOX_SIM_INTERVAL_SECONDS=30 npm run dev
CRONOX_SIM_INTERVAL_SECONDS=60 npm run dev
CRONOX_SIM_INTERVAL_SECONDS=900 npm run dev
```

## 12. Next Recommended Step

Best next upgrade path:

- add authentication and provider-specific sessions
- move SQLite to PostgreSQL for multi-user persistence
- stream event payloads into optimistic client state instead of full refetch
- add token purchase / settlement abstraction for future ERC-721 metadata mapping
