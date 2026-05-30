"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LineChart, Clock3, Inbox, History, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { fetchJson } from "@/lib/fetcher";
import { getPublicBlockchainConfig } from "@/lib/blockchain-config";
import { Logo } from "../shared/logo";
import { LiveIndicator } from "../shared/live-indicator";
import { buttonVariants } from "../ui/button";
import { Badge } from "../ui/badge";
import type { DemoContext } from "@/types/domain";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const seekerNav: NavItem[] = [
  { href: "/seeker", label: "Dashboard", icon: LayoutDashboard },
  { href: "/seeker/marketplace", label: "Marketplace", icon: Sparkles },
  { href: "/seeker/active", label: "Active Bookings", icon: Clock3 },
  { href: "/seeker/history", label: "History & Reviews", icon: History },
];

const providerNav: NavItem[] = [
  { href: "/provider", label: "Dashboard", icon: LayoutDashboard },
  { href: "/provider/biometrics", label: "Biometrics", icon: LineChart },
  { href: "/provider/tokens", label: "Token Inventory", icon: Clock3 },
  { href: "/provider/requests", label: "Booking Requests", icon: Inbox },
  { href: "/provider/sessions", label: "Completed Sessions", icon: History },
  { href: "/provider/analytics", label: "Reviews & Analytics", icon: Sparkles },
];

export function PortalShell({
  kind,
  context,
  children,
}: {
  kind: "seeker" | "provider";
  context: DemoContext | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const navItems = kind === "seeker" ? seekerNav : providerNav;
  const [isSigningOut, setIsSigningOut] = useState(false);
  const blockchain = getPublicBlockchainConfig();

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      document.documentElement.style.setProperty("--mouse-x", `${e.clientX}px`);
      document.documentElement.style.setProperty("--mouse-y", `${e.clientY}px`);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  async function signOut() {
    setIsSigningOut(true);
    try {
      await fetchJson("/api/session", {
        method: "DELETE",
      });
      router.push("/auth");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen ambient-tracking-bg">
      <div className="container-shell grid gap-8 py-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="glass-panel rounded-[32px] p-6 h-[calc(100vh-4rem)] sticky top-8 overflow-y-auto hidden-scrollbar">
          <div className="space-y-8">
            <div className="space-y-5">
              <Logo href="/" />
              <div className="space-y-2">
                <div className="text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
                  {kind === "seeker" ? "Service Seeker Portal" : "Service Provider Portal"}
                </div>
                <LiveIndicator label={`${context?.simulationIntervalSeconds ?? 60}s engine cadence`} />
                {context?.session ? (
                  <div className="space-y-1 text-sm text-[var(--foreground-soft)]">
                    <div>
                      Signed in as{" "}
                      <span className="font-medium text-white">
                        {context.session.role === "PROVIDER"
                          ? context.session.providerName ?? "Provider"
                          : context.session.seekerName ?? "Seeker"}
                      </span>
                    </div>
                    <div>{context.session.email}</div>
                    {context.session.isDemo ? (
                      <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-cyan)]">
                        Seeded Demo Identity
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="rounded-[22px] border border-white/10 bg-[rgba(11,16,29,0.72)] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent">Base Sepolia Ready</Badge>
                    <Badge variant={blockchain.mode === "shadow" ? "warning" : "success"}>
                      {blockchain.mode === "shadow" ? "Shadow Chain Mode" : "Live Chain Mode"}
                    </Badge>
                  </div>
                  <div className="mt-3 text-sm text-[var(--foreground-soft)]">
                    ERC-1155 time tokens, metadata endpoints, relayer payloads, and simulated ledger txs are active for demo review.
                  </div>
                </div>
              </div>
            </div>

            <nav className="space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition",
                      active
                        ? "bg-[rgba(122,140,255,0.16)] text-white"
                        : "text-[var(--foreground-soft)] hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <Link href="/auth" className={buttonVariants({ variant: "secondary", size: "default" })}>
              Switch Account
            </Link>
            <button
              onClick={() => void signOut()}
              disabled={isSigningOut}
              className={buttonVariants({ variant: "ghost", size: "default" })}
            >
              {isSigningOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </aside>

        <main className="space-y-8">{children}</main>
      </div>
    </div>
  );
}
