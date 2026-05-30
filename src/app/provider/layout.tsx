import { Suspense } from "react";

export default function ProviderLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense
      fallback={
        <div className="container-shell py-16 text-sm text-[var(--foreground-soft)]">
          Loading provider portal...
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
