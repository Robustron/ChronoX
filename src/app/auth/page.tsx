"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LockKeyhole, UserPlus, UsersRound } from "lucide-react";
import { useRealtimeResource } from "@/lib/use-realtime-resource";
import { fetchJson } from "@/lib/fetcher";
import type { DemoContext } from "@/types/domain";
import { NavHeader } from "@/components/shared/nav-header";
import { SectionTitle } from "@/components/shared/section-title";
import { Panel } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface SessionResponse {
  redirectTo: string;
}

type AccountRole = "SEEKER" | "PROVIDER";

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value.trim());
}

export default function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: context } = useRealtimeResource<DemoContext>("/api/demo-context");
  const nextPath = searchParams.get("next");

  const [demoProviderId, setDemoProviderId] = useState("");
  const [busyAction, setBusyAction] = useState<"sign-in" | "register" | "demo-seeker" | "demo-provider" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accountRole, setAccountRole] = useState<AccountRole>("SEEKER");
  const [signInForm, setSignInForm] = useState({
    email: "",
    password: "",
  });
  const [registerForm, setRegisterForm] = useState({
    name: "",
    email: "",
    password: "",
    title: "",
    category: "",
    expertiseTags: "Strategy, Systems Design, Advisory",
    bio: "",
    availabilitySummary: "Mon-Fri - 10 AM-6 PM IST",
    baseRateRupees: "18000",
  });

  const providerOptions = context?.providerOptions ?? [];
  const selectedDemoProviderId =
    demoProviderId || context?.defaultProviderId || providerOptions[0]?.id || "";

  async function finalizeSession(requestPromise: Promise<SessionResponse>, fallbackPath: string) {
    const result = await requestPromise;
    router.push(nextPath || result.redirectTo || fallbackPath);
    router.refresh();
  }

  async function handleSignIn() {
    const normalizedEmail = signInForm.email.trim();
    if (!isValidEmail(normalizedEmail)) {
      setError("Enter a valid email address to sign in.");
      return;
    }

    if (signInForm.password.length < 8) {
      setError("Enter your password to sign in.");
      return;
    }

    setBusyAction("sign-in");
    setError(null);

    try {
      await finalizeSession(
        fetchJson<SessionResponse>("/api/session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            mode: "sign-in",
            email: normalizedEmail,
            password: signInForm.password,
          }),
        }),
        "/auth",
      );
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Unable to sign in.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRegister() {
    const normalizedName = registerForm.name.trim();
    const normalizedEmail = registerForm.email.trim();
    const parsedExpertiseTags = registerForm.expertiseTags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    const baseRateCents = Math.round((Number(registerForm.baseRateRupees) || 0) * 100);

    if (normalizedName.length < 2) {
      setError("Add a full name before creating the account.");
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      setError("Enter a valid email address for the account.");
      return;
    }

    if (registerForm.password.length < 10) {
      setError("Use a password with at least 10 characters.");
      return;
    }

    if (accountRole === "PROVIDER") {
      if (registerForm.title.trim().length < 2) {
        setError("Add a provider title before continuing.");
        return;
      }

      if (registerForm.category.trim().length < 2) {
        setError("Add a provider category before continuing.");
        return;
      }

      if (parsedExpertiseTags.length < 2) {
        setError("Add at least two expertise tags, separated by commas.");
        return;
      }

      if (registerForm.bio.trim().length < 60) {
        setError("Provider bio should be at least 60 characters so the marketplace card feels complete.");
        return;
      }

      if (registerForm.availabilitySummary.trim().length < 8) {
        setError("Add a short availability summary before continuing.");
        return;
      }

      if (baseRateCents < 500000 || baseRateCents > 20000000) {
        setError("Base hourly rate must be between Rs. 5,000 and Rs. 2,00,000.");
        return;
      }
    }

    setBusyAction("register");
    setError(null);

    try {
      const payload =
        accountRole === "SEEKER"
          ? {
              role: "SEEKER" as const,
              name: normalizedName,
              email: normalizedEmail,
              password: registerForm.password,
            }
          : {
              role: "PROVIDER" as const,
              name: normalizedName,
              email: normalizedEmail,
              password: registerForm.password,
              title: registerForm.title.trim(),
              category: registerForm.category.trim(),
              expertiseTags: parsedExpertiseTags,
              bio: registerForm.bio.trim(),
              availabilitySummary: registerForm.availabilitySummary.trim(),
              baseRateCents,
            };

      await finalizeSession(
        fetchJson<SessionResponse>("/api/accounts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }),
        accountRole === "PROVIDER" ? "/provider" : "/seeker",
      );
    } catch (registerError) {
      setError(registerError instanceof Error ? registerError.message : "Unable to create account.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDemo(role: AccountRole) {
    setBusyAction(role === "SEEKER" ? "demo-seeker" : "demo-provider");
    setError(null);

    try {
      await finalizeSession(
        fetchJson<SessionResponse>("/api/session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            role === "SEEKER"
              ? { mode: "demo", role }
              : { mode: "demo", role, providerId: selectedDemoProviderId },
          ),
        }),
        role === "PROVIDER" ? "/provider" : "/seeker",
      );
    } catch (demoError) {
      setError(demoError instanceof Error ? demoError.message : "Unable to start demo session.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="pb-20">
      <NavHeader />
      <div className="container-shell space-y-10 py-18">
        <SectionTitle
          eyebrow="Access Control"
          title="Sign in, create an account, or enter the CronoX demo environment."
          description="The product now supports actual account creation for seekers and providers, while still preserving fast seeded demo access for walkthroughs and investor-style demos."
        />

        <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
          <Panel className="rounded-[34px] p-8">
            <div className="space-y-6">
              <Badge variant="accent" className="w-fit">
                Sign In
              </Badge>
              <div className="space-y-3">
                <h2 className="font-[var(--font-heading)] text-3xl font-semibold text-white">
                  Return to your CronoX workspace.
                </h2>
                <p className="text-sm leading-7 text-[var(--foreground-soft)]">
                  Use your account credentials to enter the seeker or provider portal tied to your profile.
                </p>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                    Email
                  </div>
                  <Input
                    value={signInForm.email}
                    placeholder="name@company.com"
                    onChange={(event) => setSignInForm({ ...signInForm, email: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                    Password
                  </div>
                  <Input
                    type="password"
                    value={signInForm.password}
                    placeholder="Your password"
                    onChange={(event) => setSignInForm({ ...signInForm, password: event.target.value })}
                  />
                </div>
              </div>
              <button
                onClick={() => void handleSignIn()}
                disabled={busyAction !== null}
                className={buttonVariants({ size: "lg" })}
              >
                {busyAction === "sign-in" ? "Signing in..." : "Sign In"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </button>
            </div>
          </Panel>

          <Panel className="rounded-[34px] p-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge variant="success" className="w-fit">
                  Create Account
                </Badge>
                <div className="flex gap-2 rounded-full border border-white/10 bg-[rgba(8,12,23,0.84)] p-1">
                  {(["SEEKER", "PROVIDER"] as const).map((role) => (
                    <button
                      key={role}
                      onClick={() => setAccountRole(role)}
                      className={`rounded-full px-4 py-2 text-xs tracking-[0.16em] transition ${
                        accountRole === role
                          ? "bg-[rgba(122,140,255,0.18)] text-white"
                          : "text-[var(--foreground-soft)]"
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="font-[var(--font-heading)] text-3xl font-semibold text-white">
                  Open a live CronoX account.
                </h2>
                <p className="text-sm leading-7 text-[var(--foreground-soft)]">
                  Seekers can start booking immediately. Providers can onboard with a real profile, initial biometric baseline, dynamic pricing, and token inventory.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                    Name
                  </div>
                  <Input
                    value={registerForm.name}
                    placeholder="Full name"
                    onChange={(event) => setRegisterForm({ ...registerForm, name: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                    Email
                  </div>
                  <Input
                    value={registerForm.email}
                    placeholder="name@company.com"
                    onChange={(event) => setRegisterForm({ ...registerForm, email: event.target.value })}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                    Password
                  </div>
                  <Input
                    type="password"
                    value={registerForm.password}
                    placeholder="At least 10 characters"
                    onChange={(event) => setRegisterForm({ ...registerForm, password: event.target.value })}
                  />
                  <div className="text-xs text-[var(--foreground-soft)]">
                    Use at least 10 characters. Provider onboarding also expects a fuller bio and two or more expertise tags.
                  </div>
                </div>
              </div>

              {accountRole === "PROVIDER" ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                      Title
                    </div>
                    <Input
                      value={registerForm.title}
                      placeholder="AI Systems Architect"
                      onChange={(event) => setRegisterForm({ ...registerForm, title: event.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                      Category
                    </div>
                    <Input
                      value={registerForm.category}
                      placeholder="AI Architecture"
                      onChange={(event) => setRegisterForm({ ...registerForm, category: event.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                      Expertise Tags
                    </div>
                    <Input
                      value={registerForm.expertiseTags}
                      placeholder="Strategy, M&A, Research"
                      onChange={(event) => setRegisterForm({ ...registerForm, expertiseTags: event.target.value })}
                    />
                    <div className="text-xs text-[var(--foreground-soft)]">
                      Separate tags with commas.
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                      Base Hourly Rate (INR)
                    </div>
                    <Input
                      type="number"
                      min={5000}
                      max={200000}
                      value={registerForm.baseRateRupees}
                      onChange={(event) =>
                        setRegisterForm({ ...registerForm, baseRateRupees: event.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                      Availability Summary
                    </div>
                    <Input
                      value={registerForm.availabilitySummary}
                      placeholder="Mon-Fri - 10 AM-6 PM IST"
                      onChange={(event) =>
                        setRegisterForm({ ...registerForm, availabilitySummary: event.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                      Bio
                    </div>
                    <Textarea
                      value={registerForm.bio}
                      placeholder="Describe the high-cognitive outcomes you deliver, your domain edge, and the kinds of clients you help."
                      onChange={(event) => setRegisterForm({ ...registerForm, bio: event.target.value })}
                    />
                    <div className="text-xs text-[var(--foreground-soft)]">
                      Aim for 60 to 420 characters so your provider profile launches complete.
                    </div>
                  </div>
                </div>
              ) : null}

              <button
                onClick={() => void handleRegister()}
                disabled={busyAction !== null}
                className={buttonVariants({ variant: "secondary", size: "lg" })}
              >
                {busyAction === "register" ? "Creating account..." : "Create Account"}
                <UserPlus className="ml-2 h-4 w-4" />
              </button>
            </div>
          </Panel>
        </div>

        <Panel className="rounded-[34px] p-8">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-3">
                <Badge variant="accent" className="w-fit">
                  Fast Demo Access
                </Badge>
                <div>
                  <h2 className="font-[var(--font-heading)] text-3xl font-semibold text-white">
                    Keep the investor-demo flow one click away.
                  </h2>
                  <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--foreground-soft)]">
                    Demo sessions still open against seeded seeker and provider identities, so you can showcase the realtime valuation engine without manual account setup.
                  </p>
                </div>
              </div>
              <div className="rounded-[24px] border border-white/10 bg-[rgba(8,12,23,0.84)] px-4 py-3 text-sm text-[var(--foreground-soft)]">
                Demo password for seeded accounts: <span className="text-white">ChronoxDemo!23</span>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Panel className="rounded-[28px] border-white/10 bg-[rgba(8,12,23,0.7)] p-6">
                <div className="space-y-5">
                  <Badge variant="success" className="w-fit">
                    Demo Seeker
                  </Badge>
                  <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-[rgba(103,232,181,0.12)] text-[var(--success)]">
                    <UsersRound className="h-6 w-6" />
                  </div>
                  <div className="space-y-3">
                    <h3 className="font-[var(--font-heading)] text-2xl font-semibold text-white">
                      Open the seeded seeker workspace.
                    </h3>
                    <p className="text-sm leading-7 text-[var(--foreground-soft)]">
                      Browse providers, reserve live tokens, and walk through the end-to-end booking lifecycle.
                    </p>
                  </div>
                  <button
                    onClick={() => void handleDemo("SEEKER")}
                    disabled={busyAction !== null}
                    className={buttonVariants({ size: "lg" })}
                  >
                    {busyAction === "demo-seeker" ? "Entering..." : "Enter Demo Seeker"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </button>
                </div>
              </Panel>

              <Panel className="rounded-[28px] border-white/10 bg-[rgba(8,12,23,0.7)] p-6">
                <div className="space-y-5">
                  <Badge variant="accent" className="w-fit">
                    Demo Provider
                  </Badge>
                  <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-[rgba(122,140,255,0.12)] text-[var(--accent-cyan)]">
                    <LockKeyhole className="h-6 w-6" />
                  </div>
                  <div className="space-y-3">
                    <h3 className="font-[var(--font-heading)] text-2xl font-semibold text-white">
                      Enter a seeded provider control plane.
                    </h3>
                    <p className="text-sm leading-7 text-[var(--foreground-soft)]">
                      Pick a provider identity and inspect biometrics, pricing, token inventory, request handling, and reviews.
                    </p>
                  </div>
                  <select
                    value={selectedDemoProviderId}
                    onChange={(event) => setDemoProviderId(event.target.value)}
                    className="h-12 w-full rounded-2xl border border-white/10 bg-[rgba(8,12,23,0.92)] px-4 text-sm text-white outline-none"
                  >
                    {providerOptions.map((provider) => (
                      <option key={provider.id} value={provider.id}>
                        {provider.name} - {provider.title}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => void handleDemo("PROVIDER")}
                    disabled={busyAction !== null || !selectedDemoProviderId}
                    className={buttonVariants({ variant: "secondary", size: "lg" })}
                  >
                    {busyAction === "demo-provider" ? "Entering..." : "Enter Demo Provider"}
                  </button>
                </div>
              </Panel>
            </div>
          </div>
        </Panel>

        {error ? (
          <Panel className="rounded-[24px] border-[rgba(255,127,152,0.22)] bg-[rgba(255,127,152,0.08)] p-5 text-sm text-[var(--danger)]">
            {error}
          </Panel>
        ) : null}
      </div>
    </div>
  );
}
