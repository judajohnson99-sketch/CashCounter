import type { DailyRewardDto } from "@/modules/tracking/dto";
import { formatInstant } from "@/modules/tracking/domain/display";
import { VerificationNote } from "@/components/platform-ui";
import { ClaimButton } from "./claim-button";

/** Daily rewards with the signed-in user's own collected marks. */
export function DailyRewards({ rewards, signedIn, timeZone }: { rewards: DailyRewardDto[]; signedIn: boolean; timeZone: string | null }) {
  if (rewards.length === 0) {
    return <p className="text-sm text-slate-600 dark:text-slate-400">Daily reward: Not confirmed</p>;
  }
  return (
    <ul className="space-y-2">
      {rewards.map((r) => (
        <li key={r.id} className="text-sm">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-medium">
              Daily {r.currencyName} ({r.currencyCode})
            </span>
            <span>{r.amountText}</span>
            <VerificationNote v={r.verification} />
          </div>
          {signedIn && r.availability && (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                <strong>{r.availability.label}</strong>
                {(r.availability.state === "UPCOMING" || r.availability.state === "COLLECTED") && r.availability.nextAvailableText
                  ? ` · next at ${r.availability.nextAvailableText}`
                  : ""}
              </span>
              {r.lastCollectedAt && (
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  You marked it collected {formatInstant(r.lastCollectedAt, timeZone)}
                </span>
              )}
              <ClaimButton rewardRuleId={r.id} lastClaimId={r.lastClaimId} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
