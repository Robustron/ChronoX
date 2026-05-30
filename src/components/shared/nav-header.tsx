import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "../ui/button";
import { Logo } from "./logo";

const links = [
  { href: "/how-it-works", label: "How It Works" },
  { href: "/seekers", label: "For Seekers" },
  { href: "/providers", label: "For Providers" },
];

export function NavHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-[rgba(4,8,19,0.58)] backdrop-blur-xl">
      <div className="container-shell flex items-center justify-between py-5">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm text-[var(--foreground-soft)] md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="transition hover:text-white">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/auth?next=/seeker" className={buttonVariants({ variant: "secondary", size: "sm" })}>
            Enter Seeker Portal
          </Link>
          <Link href="/auth?next=/provider" className={buttonVariants({ size: "sm" })}>
            Provider Portal
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
