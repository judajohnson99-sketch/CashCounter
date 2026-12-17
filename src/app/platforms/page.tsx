import type { Metadata } from "next";
import Link from "next/link";
import { Badge, MonogramTile, OfficialSiteLink, SponsoredBox } from "@/components/platform-ui";
import { listPlatforms } from "@/modules/tracking/directory";
import { listJurisdictions, pageDirectoryDeps, pageViewer } from "@/server/page-viewer";
import { DailyRewards } from "./daily-rewards";

export const metadata: Metadata = { title: "Platforms" };

export default async function PlatformsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { state } = await searchParams;
  const { user, viewer } = await pageViewer(state);
  const [platforms, states] = await Promise.all([listPlatforms(pageDirectoryDeps(), viewer), listJurisdictions()]);
  const stateName = states.find((s) => s.code === viewer.jurisdictionCode)?.name ?? null;

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Sweepstakes platforms</h1>
        <p className="text-sm text-slate-700 dark:text-slate-300">
          Free promotional rewards these platforms document, with the source and date we checked. Anything we could
          not confirm says &ldquo;Not confirmed&rdquo;. Check the operator&rsquo;s own rules before you sign up.
        </p>
        {user ? (
          <p className="text-sm">
            {stateName ? (
              <>
                Showing eligibility for <strong>{stateName}</strong>.{" "}
              </>
            ) : (
              <>No home state set, so eligibility is not shown. </>
            )}
            <Link href="/account#settings" className="underline">
              {stateName ? "Change" : "Set your state and time zone"}
            </Link>
          </p>
        ) : (
          <form method="get" className="flex flex-wrap items-end gap-2 text-sm">
            <label className="space-y-1">
              <span className="block font-medium">Your state</span>
              <select
                name="state"
                defaultValue={viewer.jurisdictionCode ?? ""}
                className="rounded-md border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Choose a state</option>
                {states.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="rounded-md border border-slate-300 px-3 py-1.5 font-medium dark:border-slate-700">
              Show eligibility
            </button>
            <span className="text-slate-600 dark:text-slate-400">
              <Link href="/register" className="underline">
                Create an account
              </Link>{" "}
              to track which daily rewards you have collected.
            </span>
          </form>
        )}
      </div>

      <ul className="space-y-4">
        {platforms.map((p) => (
          <li key={p.id} className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <MonogramTile text={p.monogram} hue={p.hue} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">
                    <Link href={`/platforms/${p.slug}`} className="hover:underline">
                      {p.name}
                    </Link>
                  </h2>
                  {p.eligibility && <Badge status={p.eligibility.overall}>{p.eligibility.label}</Badge>}
                </div>
                {p.eligibility && <p className="text-xs text-slate-600 dark:text-slate-400">{p.eligibility.message}</p>}
                {p.operationalNotice && (
                  <p className="rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-100">
                    {p.operationalNotice}
                  </p>
                )}
              </div>
            </div>
            <DailyRewards rewards={p.dailyRewards} signedIn={!!user} timeZone={viewer.timeZone} />
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/platforms/${p.slug}`}
                className="inline-block rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Details and sources
              </Link>
              {p.officialUrl && <OfficialSiteLink href={p.officialUrl} />}
            </div>
            {p.sponsored && <SponsoredBox link={p.sponsored} platformName={p.name} />}
          </li>
        ))}
      </ul>
      {platforms.length === 0 && <p>No platforms yet.</p>}
    </section>
  );
}
