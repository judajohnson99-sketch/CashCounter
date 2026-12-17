import type { EligibilityStatus, VerificationStatus } from "@/modules/platforms/domain/types";
import type { SponsoredLinkDto, VerificationDto } from "@/modules/tracking/dto";
import { formatInstant, VERIFICATION_LABEL } from "@/modules/tracking/domain/display";

/** Generated monogram tile. Operator logos are never copied or hotlinked. */
export function MonogramTile({ text, hue, size = "md" }: { text: string; hue: number; size?: "md" | "lg" }) {
  const dims = size === "lg" ? "h-14 w-14 text-xl" : "h-11 w-11 text-base";
  return (
    <div
      aria-hidden="true"
      className={`${dims} flex shrink-0 items-center justify-center rounded-lg font-semibold text-white`}
      style={{ backgroundColor: `hsl(${hue} 45% 38%)` }}
    >
      {text}
    </div>
  );
}

const ELIGIBILITY_STYLE: Record<EligibilityStatus, string> = {
  AVAILABLE: "border-teal-300 bg-teal-50 text-teal-900 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-100",
  PARTIALLY_AVAILABLE: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100",
  RESTRICTED: "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100",
  UNKNOWN: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
};

export function Badge({ status, children }: { status: EligibilityStatus; children: React.ReactNode }) {
  return <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${ELIGIBILITY_STYLE[status]}`}>{children}</span>;
}

export function VerificationNote({ v, label }: { v: VerificationDto | { status: VerificationStatus | null; lastVerifiedAt?: string | null; stale?: boolean }; label?: string }) {
  const status = v.status;
  const text = status ? VERIFICATION_LABEL[status] : "Not confirmed";
  const date = v.lastVerifiedAt ? ` · checked ${formatInstant(v.lastVerifiedAt, null, { dateOnly: true })}` : "";
  return (
    <span className="text-xs text-slate-600 dark:text-slate-400">
      {label ? `${label}: ` : ""}
      {text}
      {date}
      {v.stale && status !== "OUTDATED" && v.lastVerifiedAt ? " · may be out of date" : ""}
    </span>
  );
}

/** Link to an operator's official site. Opens in a new tab and sends no referrer. */
export function OfficialSiteLink({ href, children = "Official site" }: { href: string; children?: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
    >
      {children} <span aria-hidden="true">↗</span>
    </a>
  );
}

/**
 * Our affiliate link: always labelled, visually separate from the official-site button,
 * and marked rel="sponsored". It never affects order, eligibility or verification display.
 */
export function SponsoredBox({ link, platformName }: { link: SponsoredLinkDto; platformName: string }) {
  return (
    <aside aria-label="Sponsored link" className="rounded-md border border-dashed border-slate-300 p-3 text-sm dark:border-slate-700">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{link.label}</p>
      <p className="mt-1">
        <a href={link.url} target="_blank" rel="sponsored noopener noreferrer nofollow" className="font-medium underline">
          Sign up for {platformName} with our partner link
        </a>
      </p>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
        We may receive a commission if you sign up through this link. It does not change how platforms are ordered or
        what we show about them.
        {link.termsUrl ? (
          <>
            {" "}
            <a href={link.termsUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
              Partner terms
            </a>
            .
          </>
        ) : null}
      </p>
    </aside>
  );
}
