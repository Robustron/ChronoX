import { Suspense } from "react";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <div className="container-shell py-16 text-sm text-[var(--foreground-soft)]">
          Loading demo access...
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
