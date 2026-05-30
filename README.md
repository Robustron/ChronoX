# CronoX

CronoX is a polished MVP for AI-driven dynamic valuation and tokenization of professional time across three connected surfaces:

- Marketing website
- Service seeker portal
- Service provider portal

The app uses Next.js, TypeScript, Tailwind CSS, Prisma, Socket.io, Framer Motion, Recharts, and a server-side biometric simulation engine to keep both portals synchronized.

## UI/UX Highlights

- **Cinematic Vertical Scrolling**: Landing page and provider dashboards feature full-viewport snap scrolling for a premium presentation format.
- **3D Reactive Glass Panels**: UI components tilt and shift along the Z-axis in response to cursor movement.
- **Ambient Mouse Tracking**: A soft radial glow follows the user's cursor across the entire application interface.
## Blockchain-Ready Layer

CronoX now includes a blockchain-ready projection for every time token:

- ERC-1155 contract scaffold at `contracts/CronoxTimeToken1155.sol`
- Deterministic on-chain token IDs and metadata URIs
- Token chain states: `PREPARED`, `RESERVED`, `CONSUMED`, `VOIDED`
- Metadata and SVG image endpoints for each token
- Relayer preparation endpoint for mint, reserve, and consume payloads

Useful endpoints:

- `/api/blockchain/config`
- `/api/blockchain/tokens/:tokenId/prepare`
- `/api/tokens/:tokenId/metadata`
- `/api/tokens/:tokenId/image`

## Quick Start

1. Copy `.env.example` to `.env`
2. Install dependencies
3. Push the schema
4. Seed the demo data
5. Start the app

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Open [http://localhost:3000/auth](http://localhost:3000/auth).

If you want the blockchain-ready metadata URIs to resolve correctly outside local development, set `NEXT_PUBLIC_APP_URL` to the deployed app URL.

## Accounts

CronoX now supports:

- Real account signup for seekers
- Real account signup for providers
- Password-based sign in
- Seeded demo access for walkthroughs

Demo credentials:

- Seeker email: `david@foundry.capital`
- Provider emails: `amelia@chronox.demo`, `victor@chronox.demo`, `priya@chronox.demo`, `elias@chronox.demo`, `lina@chronox.demo`
- Shared demo password: `ChronoxDemo!23`

## Demo Mode

CronoX defaults to a fast demo refresh cadence:

- `CRONOX_SIM_INTERVAL_SECONDS=60` updates biometrics, focus score, and future token pricing every 60 seconds
- `CRONOX_SIM_INTERVAL_SECONDS=30` is useful for a faster investor demo
- `CRONOX_SIM_INTERVAL_SECONDS=900` mirrors a 15-minute production cadence

## PostgreSQL Deployment Path

Local development uses SQLite by default for fast setup. A Postgres-ready Prisma schema is included at `prisma/schema.postgres.prisma`.

Use these commands when you want to target Postgres instead:

```bash
npm run db:generate:postgres
npm run db:push:postgres
npm run db:seed
npm run build:postgres
```

For Postgres mode, set `DATABASE_URL` to a PostgreSQL connection string before running those commands.

## Docker

Build the default SQLite image:

```bash
docker build -t chronox .
```

Build a Postgres-targeted image:

```bash
docker build --build-arg BUILD_TARGET=postgres -t chronox .
```

Run:

```bash
docker run --env-file .env -p 3000:3000 chronox
```

## Documentation

- [Architecture](./docs/architecture.md)
