"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { API_V1 } from "@/contracts/v1";
import { FormMessage } from "@/components/form";
import { useApiForm } from "@/components/use-api-form";
import { api } from "@/lib/api-client";

/** The user types in a balance they saw on the operator's site. It is stored as "recorded by you". */
export function BalanceForm({ platformId, currencies }: { platformId: string; currencies: string[] }) {
  const { state, run } = useApiForm();
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const options = currencies.length ? currencies : ["SC", "GC"];
  return (
    <form
      noValidate
      className="flex flex-wrap items-end gap-2 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        setSaved(false);
        const res = await run(() =>
          api("POST", API_V1.balances, {
            platformId,
            currencyCode: String(f.get("currencyCode") ?? ""),
            amount: String(f.get("amount") ?? ""),
          }),
        );
        if (res) {
          form.reset();
          setSaved(true);
          router.refresh();
        }
      }}
    >
      <label className="space-y-1">
        <span className="block font-medium">Currency</span>
        <select name="currencyCode" className="rounded-md border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900">
          {options.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="space-y-1">
        <span className="block font-medium">Amount</span>
        <input
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="e.g. 12.50"
          aria-invalid={state.fields.amount ? true : undefined}
          className="w-32 rounded-md border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
        />
      </label>
      <button type="submit" disabled={state.pending} className="rounded-md bg-teal-700 px-3 py-1.5 font-medium text-white disabled:opacity-60">
        {state.pending ? "Saving…" : "Save balance"}
      </button>
      <div className="w-full">
        {state.error && <FormMessage kind="error">{state.fields.amount ?? state.error}</FormMessage>}
        {saved && <FormMessage kind="success">Saved. This is your own record; we cannot check it with the operator.</FormMessage>}
      </div>
    </form>
  );
}
