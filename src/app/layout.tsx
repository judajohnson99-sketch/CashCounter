import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/server/current-user";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SweepRewards", template: "%s · SweepRewards" },
  description: "Organize free promotional rewards from sweepstakes platforms in one place.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f766e",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <nav className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3" aria-label="Main">
            <Link href="/" className="font-semibold text-teal-700 dark:text-teal-400">
              SweepRewards
            </Link>
            <div className="flex items-center gap-3 text-sm">
              <Link href="/platforms" className="hover:underline">
                Platforms
              </Link>
              {user ? (
                <>
                  <Link href="/account" className="hover:underline">
                    Account
                  </Link>
                  <SignOutButton />
                </>
              ) : (
                <>
                  <Link href="/login" className="hover:underline">
                    Sign in
                  </Link>
                  <Link href="/register" className="rounded-md bg-teal-700 px-3 py-1.5 font-medium text-white hover:bg-teal-800">
                    Create account
                  </Link>
                </>
              )}
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-slate-200 px-4 py-6 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <div className="mx-auto max-w-3xl space-y-2">
            <p>
              SweepRewards is an information and organization tool for free promotional rewards. It is not a gambling
              product. Promotional currency is not cash. Never play more than you planned to meet a playthrough
              requirement.
            </p>
            <p>
              If gambling is causing problems for you or someone you know, call the National Problem Gambling Helpline at{" "}
              <a href="tel:18004262537" className="font-medium underline">
                1-800-GAMBLER
              </a>
              .
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
