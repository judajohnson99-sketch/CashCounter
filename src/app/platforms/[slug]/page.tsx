import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, MonogramTile, OfficialSiteLink, SponsoredBox, VerificationNote } from "@/components/platform-ui";
import type { SourceDto } from "@/modules/tracking/dto";
import { getPlatformDetail } from "@/modules/tracking/directory";
import { formatInstant, NOT_CONFIRMED, trimDecimal } from "@/modules/tracking/domain/display";
import { pageDirectoryDeps, pageViewer } from "@/server/page-viewer";
import { DailyRewards } from "../daily-rewards";
import { BalanceForm } from "./balance-form";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const metadata: Metadata = { title: "Platform details" };

function Sources({ sources }: { sources: SourceDto[] }) {
  if (sources.length === 0) return <p className="text-xs text-slate-600 dark:text-slate-400">Source: {NOT_CONFIRMED}</p>;
  return (
    <ul className="text-xs text-slate-600 dark:text-slate-400">
      {sources.map((s) => (
        <li key={s.url}>
          Source ({s.type.replaceAll("_", " ").toLowerCase()}):{" "}
          <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline">
            {s.title ?? s.url}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Fact({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="flex gap-2 text-sm">
      <dt className="min-w-44 font-medium">{label}</dt>
      <dd>{value === null || value === "" ? NOT_CONFIRMED : value}</dd>
    </div>
  );
}

const TYPE_LABEL: Record<string, string> = {
  DAILY_BONUS: "Daily bonus",
  SIGNUP_BONUS: "Sign-up bonus",
  MAIL_IN_REQUEST: "Mail-in request",
  SOCIAL_MEDIA_PROMO: "Social media promotion",
  REFERRAL_BONUS: "Referral bonus",
  LOYALTY: "Loyalty",
  OTHER: "Other",
};

const CHECK_LABEL: Record<string, string> = {
  REGISTRATION: "Create an account",
  ENTERTAINMENT: "Free-play coins",
  SWEEPSTAKES: "Sweepstakes play",
  PROMO_CURRENCY: "Promotional currency offers",
  REDEMPTION: "Prize redemption",
};

export default async function PlatformPage({ params, searchParams }: Props) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();
  const { state } = await searchParams;
  const { user, viewer } = await pageViewer(state);
  const p = await getPlatformDetail(pageDirectoryDeps(), viewer, slug);
  if (!p) notFound();
  const currencies = [...new Set([...p.rewards.map((r) => r.currencyCode), ...p.redemption.map((r) => r.currencyCode)])].sort();

  return (
    <article className="space-y-8">
      <p className="text-sm">
        <Link href="/platforms" className="underline">
          ← All platforms
        </Link>
      </p>
      <header className="space-y-3">
        <div className="flex items-center gap-3">
          <MonogramTile text={p.monogram} hue={p.hue} size="lg" />
          <div>
            <h1 className="text-2xl font-semibold">{p.name}</h1>
            <VerificationNote v={p.verification} label="Platform facts" />
          </div>
        </div>
        {p.description && <p className="text-sm text-slate-700 dark:text-slate-300">{p.description}</p>}
        {p.operationalNotice && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">{p.operationalNotice}</p>
        )}
        <dl className="space-y-1">
          <Fact label="Operator (legal entity)" value={p.legalEntity} />
        </dl>
        <div className="flex flex-wrap gap-2">
          {p.officialUrl && <OfficialSiteLink href={p.officialUrl} />}
          {p.rulesUrl && <OfficialSiteLink href={p.rulesUrl}>Official rules</OfficialSiteLink>}
          {p.supportUrl && <OfficialSiteLink href={p.supportUrl}>Support</OfficialSiteLink>}
        </div>
        <Sources sources={p.sources} />
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">In your state</h2>
        {p.eligibility ? (
          <>
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <Badge status={p.eligibility.overall}>{p.eligibility.label}</Badge>
              <span>{p.eligibility.message}</span>
            </p>
            <ul className="space-y-3">
              {p.eligibilityChecks.map((c) => (
                <li key={c.checkType} className="space-y-1 rounded-md border border-slate-200 p-3 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium">{CHECK_LABEL[c.checkType] ?? c.checkType}</span>
                    <Badge status={c.status}>{c.status === "UNKNOWN" ? NOT_CONFIRMED : c.label.replace(" in your state", "")}</Badge>
                    {c.status !== "UNKNOWN" && <VerificationNote v={{ status: c.verificationStatus, stale: c.stale }} />}
                  </div>
                  {c.notes.map((n) => (
                    <p key={n} className="text-xs text-slate-700 dark:text-slate-300">
                      {n}
                    </p>
                  ))}
                  {c.status !== "UNKNOWN" && <Sources sources={c.sources} />}
                </li>
              ))}
            </ul>
          </>
        ) : user ? (
          <p className="text-sm">
            <Link href="/account#settings" className="underline">
              Set your home state
            </Link>{" "}
            to see eligibility.
          </p>
        ) : (
          <p className="text-sm">
            Choose your state on the{" "}
            <Link href="/platforms" className="underline">
              platforms page
            </Link>{" "}
            to see eligibility.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Daily rewards</h2>
        <DailyRewards rewards={p.dailyRewards} signedIn={!!user} timeZone={viewer.timeZone} />
        {!user && (
          <p className="text-sm">
            <Link href="/login" className="underline">
              Sign in
            </Link>{" "}
            to keep track of what you have collected.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">All documented promotional rewards</h2>
        {p.rewards.length === 0 && <p className="text-sm">{NOT_CONFIRMED}</p>}
        <ul className="space-y-3">
          {p.rewards.map((r) => (
            <li key={r.id} className="space-y-1 rounded-md border border-slate-200 p-3 dark:border-slate-800">
              <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-medium">{TYPE_LABEL[r.rewardType] ?? r.rewardType}</span>
                <span>
                  {r.amountText} ({r.currencyName})
                </span>
                <VerificationNote v={r.verification} />
              </div>
              <p className="text-xs">{r.resetText}</p>
              {r.eligibilityNotes && <p className="text-xs text-slate-700 dark:text-slate-300">{r.eligibilityNotes}</p>}
              <Sources sources={r.sources} />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Prize redemption rules</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Promotional currency is not cash. Never play more than you planned just to meet a playthrough requirement.
        </p>
        {p.redemption.length === 0 && <p className="text-sm">{NOT_CONFIRMED}</p>}
        {p.redemption.map((r) => (
          <div key={r.currencyCode} className="space-y-2 rounded-md border border-slate-200 p-3 dark:border-slate-800">
            <VerificationNote v={r.verification} />
            <dl className="space-y-1">
              <Fact label="Currency" value={r.currencyCode} />
              <Fact label="Minimum for a cash prize" value={trimDecimal(r.minCashRedemption) && `${trimDecimal(r.minCashRedemption)} ${r.currencyCode}`} />
              <Fact label="Minimum for a gift card" value={trimDecimal(r.minGiftCardRedemption) && `${trimDecimal(r.minGiftCardRedemption)} ${r.currencyCode}`} />
              <Fact label="Stated prize value per unit" value={trimDecimal(r.usdValuePerUnit) && `US$${trimDecimal(r.usdValuePerUnit)}`} />
              <Fact label="Playthrough" value={trimDecimal(r.playthroughMultiplier) && `${trimDecimal(r.playthroughMultiplier)}x`} />
              <Fact label="Playthrough notes" value={r.playthroughNotes} />
              <Fact label="Minimum age" value={r.minimumAge} />
              <Fact label="Identity checks" value={r.verificationRequirements} />
              <Fact label="Expiry" value={r.expirationRules} />
              <Fact label="Other conditions" value={r.additionalConditions} />
            </dl>
            <Sources sources={r.sources} />
          </div>
        ))}
      </section>

      {p.referrals.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Operator&rsquo;s refer-a-friend program</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">This is the operator&rsquo;s own program, not a link from us.</p>
          {p.referrals.map((r, i) => (
            <div key={i} className="space-y-2 rounded-md border border-slate-200 p-3 dark:border-slate-800">
              <VerificationNote v={r.verification} />
              <dl className="space-y-1">
                <Fact label="Program" value={r.description} />
                <Fact label="Reward for the referrer" value={r.referrerReward} />
                <Fact label="Reward for the new player" value={r.refereeReward} />
                <Fact label="Requirements" value={r.requirements} />
              </dl>
              <Sources sources={r.sources} />
            </div>
          ))}
        </section>
      )}

      {user && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Your balances</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Recorded by you. SweepRewards cannot see or verify balances with the operator.
          </p>
          {p.balances.length > 0 ? (
            <ul className="text-sm">
              {p.balances.map((b) => (
                <li key={b.id}>
                  <strong>
                    {trimDecimal(b.amount)} {b.currencyCode}
                  </strong>{" "}
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    {b.label} on {formatInstant(b.recordedAt, viewer.timeZone)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">None recorded yet.</p>
          )}
          <BalanceForm platformId={p.id} currencies={currencies} />
        </section>
      )}

      {p.sponsored && <SponsoredBox link={p.sponsored} platformName={p.name} />}
    </article>
  );
}
