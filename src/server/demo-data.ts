export interface ProviderSeed {
  id: string;
  name: string;
  accountEmail: string;
  title: string;
  category: string;
  expertiseTags: string[];
  bio: string;
  availabilitySummary: string;
  profileImage: string;
  baseRateCents: number;
  rating: number;
  totalSessions: number;
  demandIndex: number;
  reputationFactor: number;
  biometrics: {
    sleepScore: number;
    heartRate: number;
    heartRateVariability: number;
    exerciseScore: number;
    screenTimeHours: number;
    sleepHours: number;
  };
}

export const SEEKER_SEED = {
  id: "seeker-david-sloan",
  name: "Aarav Khanna",
  email: "aarav@indusventures.in",
};

export const PROVIDER_SEEDS: ProviderSeed[] = [
  {
    id: "provider-amelia-yang",
    name: "Ananya Rao",
    accountEmail: "ananya@chronox.demo",
    title: "AI System Architect",
    category: "AI Architecture",
    expertiseTags: ["Agent Design", "RAG Systems", "Evaluation Pipelines"],
    bio: "Designs enterprise AI operating models for Indian fintech, SaaS, and GCC teams shipping copilots, orchestration layers, and model-risk controls.",
    availabilitySummary: "Mon-Thu - 11 AM-7 PM IST",
    profileImage: "AR",
    baseRateCents: 1800000,
    rating: 4.9,
    totalSessions: 148,
    demandIndex: 1.18,
    reputationFactor: 1.14,
    biometrics: {
      sleepScore: 88,
      heartRate: 61,
      heartRateVariability: 74,
      exerciseScore: 78,
      screenTimeHours: 6.2,
      sleepHours: 7.8,
    },
  },
  {
    id: "provider-victor-hale",
    name: "Vikram Mehta",
    accountEmail: "vikram@chronox.demo",
    title: "Corporate Lawyer",
    category: "Legal Strategy",
    expertiseTags: ["M&A Counsel", "Deal Structuring", "Governance"],
    bio: "Advises founders, PE funds, and growth-stage boards on transaction structuring, shareholder control, and governance pressure points in India-first ventures.",
    availabilitySummary: "Tue-Fri - 10 AM-6 PM IST",
    profileImage: "VM",
    baseRateCents: 2200000,
    rating: 4.8,
    totalSessions: 196,
    demandIndex: 1.22,
    reputationFactor: 1.18,
    biometrics: {
      sleepScore: 82,
      heartRate: 64,
      heartRateVariability: 69,
      exerciseScore: 65,
      screenTimeHours: 7.1,
      sleepHours: 7.2,
    },
  },
  {
    id: "provider-priya-sen",
    name: "Priya Sen",
    accountEmail: "priya@chronox.demo",
    title: "Product Strategist",
    category: "Product Strategy",
    expertiseTags: ["Growth Diagnostics", "Roadmap Design", "Pricing Strategy"],
    bio: "Turns noisy customer signals into decisive growth plans, launch narratives, and operating rhythms for India and APAC software teams.",
    availabilitySummary: "Mon-Fri - 12 PM-8 PM IST",
    profileImage: "PS",
    baseRateCents: 1450000,
    rating: 4.7,
    totalSessions: 124,
    demandIndex: 1.08,
    reputationFactor: 1.1,
    biometrics: {
      sleepScore: 91,
      heartRate: 59,
      heartRateVariability: 81,
      exerciseScore: 84,
      screenTimeHours: 5.4,
      sleepHours: 8.1,
    },
  },
  {
    id: "provider-elias-morrow",
    name: "Arjun Iyer",
    accountEmail: "arjun@chronox.demo",
    title: "Research Consultant",
    category: "Research Advisory",
    expertiseTags: ["Market Research", "Competitive Intel", "Signal Synthesis"],
    bio: "Builds decision-grade research briefs for operators navigating new categories, competitive shifts, and strategic bets across the Indian market.",
    availabilitySummary: "Mon-Wed - 9 AM-4 PM IST",
    profileImage: "AI",
    baseRateCents: 1250000,
    rating: 4.8,
    totalSessions: 96,
    demandIndex: 1.02,
    reputationFactor: 1.08,
    biometrics: {
      sleepScore: 79,
      heartRate: 66,
      heartRateVariability: 63,
      exerciseScore: 72,
      screenTimeHours: 6.9,
      sleepHours: 6.9,
    },
  },
  {
    id: "provider-lina-ortega",
    name: "Kavya Malhotra",
    accountEmail: "kavya@chronox.demo",
    title: "Startup Advisor",
    category: "Executive Advisory",
    expertiseTags: ["Fundraising", "Board Readiness", "Go-to-Market"],
    bio: "Works with founders on strategic narrative, capital readiness, and disciplined execution during inflection-point quarters in India and Southeast Asia.",
    availabilitySummary: "Mon-Fri - 1 PM-7 PM IST",
    profileImage: "KM",
    baseRateCents: 2000000,
    rating: 4.9,
    totalSessions: 173,
    demandIndex: 1.17,
    reputationFactor: 1.16,
    biometrics: {
      sleepScore: 86,
      heartRate: 62,
      heartRateVariability: 76,
      exerciseScore: 70,
      screenTimeHours: 6.3,
      sleepHours: 7.5,
    },
  },
];
