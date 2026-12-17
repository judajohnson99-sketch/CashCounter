"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { API_V1, type ClaimResponse, type OkResponse } from "@/contracts/v1";
import { api } from "@/lib/api-client";

/**
 * The user records that they collected a reward on the operator's own site.
 * This app never logs in to, or claims anything from, an operator.
 */
export function ClaimButton({ rewardRuleId, lastClaimId }: { rewardRuleId: string; lastClaimId: string | null }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(call: () => Promise<{ ok: boolean; error?: { message: string } }>) {
    setPending(true);
    setError(null);
    const res = await call();
    setPending(false);
    if (!res.ok) setError(res.error?.message ?? "Something went wrong.");
    else router.refresh();
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => api<ClaimResponse>("POST", API_V1.claims, { rewardRuleId }))}
        className="rounded-md bg-teal-700 px-3 py-1 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        I collected it
      </button>
      {lastClaimId && (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => api<OkResponse>("DELETE", API_V1.claim(lastClaimId)))}
          className="text-sm underline disabled:opacity-60"
        >
          Undo last mark
        </button>
      )}
      {error && (
        <span role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </span>
      )}
    </span>
  );
}
