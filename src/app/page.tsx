import Link from "next/link";
import { getCurrentUser } from "@/server/current-user";

export default async function HomePage() {
  const user = await getCurrentUser();
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Keep track of free promotional rewards</h1>
      <p className="text-slate-700 dark:text-slate-300">
        SweepRewards helps you organize the free promotional rewards that sweepstakes platforms offer. Information we
        cannot confirm is shown as &ldquo;Not confirmed&rdquo;.
      </p>
      <p>
        <Link href="/platforms" className="inline-block rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800">
          Browse platforms
        </Link>
      </p>
      {user ? (
        <p>
          Signed in as <strong>{user.email}</strong>. <Link href="/account" className="underline">Manage your account</Link>.
        </p>
      ) : (
        <p className="flex gap-3">
          <Link href="/register" className="rounded-md border border-slate-300 px-4 py-2 font-medium dark:border-slate-700">
            Create account
          </Link>
          <Link href="/login" className="rounded-md border border-slate-300 px-4 py-2 font-medium dark:border-slate-700">
            Sign in
          </Link>
        </p>
      )}
    </section>
  );
}
