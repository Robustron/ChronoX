import { randomUUID } from "node:crypto";
import { FocusLabel, type PrismaClient, type UserAccount } from "@prisma/client";
import { DEMO_ACCOUNT_PASSWORD, DEFAULT_SEEKER_EMAIL } from "../lib/demo-config";
import { normalizeEmail, hashPassword, verifyPassword } from "../lib/passwords";
import { prisma } from "../lib/prisma";
import type { DemoSession } from "../types/domain";
import { computeFocusScore } from "./focus";
import { computeDynamicRate } from "./pricing";
import { PROVIDER_SEEDS } from "./demo-data";
import { syncProviderTokens } from "./tokens";

interface AccountRecord extends UserAccount {
  seeker: {
    id: string;
    name: string;
  } | null;
  provider: {
    id: string;
    name: string;
  } | null;
}

export interface RegisterSeekerAccountInput {
  name: string;
  email: string;
  password: string;
}

export interface RegisterProviderAccountInput extends RegisterSeekerAccountInput {
  title: string;
  category: string;
  expertiseTags: string[];
  bio: string;
  availabilitySummary: string;
  baseRateCents: number;
}

function labelToEnum(label: string): FocusLabel {
  if (label === "Peak Flow") {
    return FocusLabel.PEAK_FLOW;
  }

  if (label === "High Focus") {
    return FocusLabel.HIGH_FOCUS;
  }

  if (label === "Stable") {
    return FocusLabel.STABLE;
  }

  return FocusLabel.LOW_FOCUS;
}

function accountToSession(account: AccountRecord): DemoSession {
  if (account.role === "PROVIDER") {
    return {
      role: "PROVIDER",
      accountId: account.id,
      email: account.email,
      providerId: account.provider?.id,
      providerName: account.provider?.name ?? account.name,
      createdAt: new Date().toISOString(),
      isDemo: account.isDemo,
    };
  }

  return {
    role: "SEEKER",
    accountId: account.id,
    email: account.email,
    seekerId: account.seeker?.id,
    seekerName: account.seeker?.name ?? account.name,
    createdAt: new Date().toISOString(),
    isDemo: account.isDemo,
  };
}

function initialsFromName(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function rangedValue(seed: number, min: number, max: number, decimals = 0) {
  const normalized = (seed % 10_000) / 10_000;
  const raw = min + normalized * (max - min);
  return decimals > 0 ? Number(raw.toFixed(decimals)) : Math.round(raw);
}

function createInitialBiometrics(name: string, category: string) {
  const seed = hashString(`${name}:${category}`);
  const categoryBias =
    category.toLowerCase().includes("legal")
      ? 120
      : category.toLowerCase().includes("research")
        ? 320
        : category.toLowerCase().includes("product")
          ? 520
          : category.toLowerCase().includes("ai")
            ? 760
            : 940;

  return {
    sleepScore: rangedValue(seed + categoryBias, 74, 92),
    heartRate: rangedValue(seed + categoryBias * 2, 57, 68),
    heartRateVariability: rangedValue(seed + categoryBias * 3, 58, 82),
    exerciseScore: rangedValue(seed + categoryBias * 4, 61, 86),
    screenTimeHours: rangedValue(seed + categoryBias * 5, 4.2, 7.4, 1),
    sleepHours: rangedValue(seed + categoryBias * 6, 6.8, 8.2, 1),
  };
}

async function getAccountByEmail(email: string) {
  return prisma.userAccount.findUnique({
    where: {
      email: normalizeEmail(email),
    },
    include: {
      seeker: {
        select: {
          id: true,
          name: true,
        },
      },
      provider: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

async function ensureEmailAvailable(email: string) {
  const normalizedEmail = normalizeEmail(email);
  const existing = await prisma.userAccount.findUnique({
    where: {
      email: normalizedEmail,
    },
    select: {
      id: true,
    },
  });

  if (existing) {
    throw new Error("An account already exists for that email.");
  }

  return normalizedEmail;
}

export async function authenticateAccount(email: string, password: string) {
  const account = await getAccountByEmail(email);
  if (!account || !verifyPassword(password, account.passwordHash)) {
    throw new Error("Invalid email or password.");
  }

  return accountToSession(account);
}

export async function registerSeekerAccount(input: RegisterSeekerAccountInput) {
  const email = await ensureEmailAvailable(input.email);
  const seekerId = `seeker-${randomUUID()}`;

  const account = await prisma.userAccount.create({
    data: {
      name: input.name.trim(),
      email,
      passwordHash: hashPassword(input.password),
      role: "SEEKER",
      seeker: {
        create: {
          id: seekerId,
          name: input.name.trim(),
          email,
        },
      },
    },
    include: {
      seeker: {
        select: {
          id: true,
          name: true,
        },
      },
      provider: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return accountToSession(account);
}

export async function registerProviderAccount(input: RegisterProviderAccountInput) {
  const email = await ensureEmailAvailable(input.email);
  const providerId = `provider-${randomUUID()}`;
  const biometrics = createInitialBiometrics(input.name, input.category);
  const focus = computeFocusScore(biometrics);
  const demandIndex = 1.04;
  const reputationFactor = 1;
  const currentRateCents = computeDynamicRate({
    baseRateCents: input.baseRateCents,
    focusScore: focus.focusScore,
    demandIndex,
    reputationFactor,
  });

  const account = await prisma.userAccount.create({
    data: {
      name: input.name.trim(),
      email,
      passwordHash: hashPassword(input.password),
      role: "PROVIDER",
      provider: {
        create: {
          id: providerId,
          name: input.name.trim(),
          title: input.title.trim(),
          category: input.category.trim(),
          expertiseTags: input.expertiseTags.join("|"),
          bio: input.bio.trim(),
          availabilitySummary: input.availabilitySummary.trim(),
          profileImage: initialsFromName(input.name),
          baseRateCents: input.baseRateCents,
          currentRateCents,
          previousRateCents: input.baseRateCents,
          rating: 0,
          totalSessions: 0,
          demandIndex,
          reputationFactor,
          biometrics: {
            create: {
              baselineSleepScore: biometrics.sleepScore,
              baselineHeartRate: biometrics.heartRate,
              baselineHeartRateVariability: biometrics.heartRateVariability,
              baselineExerciseScore: biometrics.exerciseScore,
              baselineScreenTimeHours: biometrics.screenTimeHours,
              baselineSleepHours: biometrics.sleepHours,
              ...biometrics,
              fatigueTrend: 0,
              recoveryTrend: 0,
              strainTrend: 0,
              focusScore: focus.focusScore,
              focusLabel: labelToEnum(focus.focusLabel),
            },
          },
          rateHistory: {
            create: {
              id: `snapshot-${providerId}-initial`,
              dynamicRateCents: currentRateCents,
              previousRateCents: input.baseRateCents,
              focusScore: focus.focusScore,
            },
          },
        },
      },
    },
    include: {
      seeker: {
        select: {
          id: true,
          name: true,
        },
      },
      provider: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  await syncProviderTokens({
    providerId,
    dynamicRateCents: currentRateCents,
    focusScore: focus.focusScore,
  });

  return accountToSession(account);
}

export async function createDemoSeekerSession() {
  const account = await getAccountByEmail(DEFAULT_SEEKER_EMAIL);
  if (!account || account.role !== "SEEKER") {
    throw new Error("Demo seeker account not found.");
  }

  return accountToSession(account);
}

export async function createDemoProviderSession(providerId: string) {
  const account = await prisma.userAccount.findFirst({
    where: {
      providerId,
      role: "PROVIDER",
      isDemo: true,
    },
    include: {
      seeker: {
        select: {
          id: true,
          name: true,
        },
      },
      provider: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!account) {
    throw new Error("Demo provider account not found.");
  }

  return accountToSession(account);
}

export async function ensureSeedAccounts(client: PrismaClient) {
  const demoPasswordHash = hashPassword(DEMO_ACCOUNT_PASSWORD);

  const seeker = await client.seeker.findUnique({
    where: {
      email: DEFAULT_SEEKER_EMAIL,
    },
  });

  if (seeker) {
    await client.userAccount.upsert({
      where: {
        email: normalizeEmail(DEFAULT_SEEKER_EMAIL),
      },
      update: {
        name: seeker.name,
        passwordHash: demoPasswordHash,
        role: "SEEKER",
        seekerId: seeker.id,
        providerId: null,
        isDemo: true,
      },
      create: {
        name: seeker.name,
        email: normalizeEmail(DEFAULT_SEEKER_EMAIL),
        passwordHash: demoPasswordHash,
        role: "SEEKER",
        seekerId: seeker.id,
        isDemo: true,
      },
    });
  }

  for (const providerSeed of PROVIDER_SEEDS) {
    const provider = await client.provider.findUnique({
      where: {
        id: providerSeed.id,
      },
    });

    if (!provider) {
      continue;
    }

    await client.userAccount.upsert({
      where: {
        email: normalizeEmail(providerSeed.accountEmail),
      },
      update: {
        name: provider.name,
        passwordHash: demoPasswordHash,
        role: "PROVIDER",
        providerId: provider.id,
        seekerId: null,
        isDemo: true,
      },
      create: {
        name: provider.name,
        email: normalizeEmail(providerSeed.accountEmail),
        passwordHash: demoPasswordHash,
        role: "PROVIDER",
        providerId: provider.id,
        isDemo: true,
      },
    });
  }
}
