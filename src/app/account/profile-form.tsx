"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { API_V1, type ProfileResponse } from "@/contracts/v1";
import { FormMessage, SubmitButton } from "@/components/form";
import { useApiForm } from "@/components/use-api-form";
import { api } from "@/lib/api-client";

const selectCls = "block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base dark:border-slate-700 dark:bg-slate-900";

export function ProfileForm(props: { states: { code: string; name: string }[]; homeState: string | null; timeZone: string | null }) {
  const { state, run } = useApiForm();
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const zones = useMemo(() => {
    try {
      return Intl.supportedValuesOf("timeZone");
    } catch {
      return [] as string[];
    }
  }, []);
  const deviceZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const initialZone = props.timeZone ?? deviceZone ?? "";
  const zoneOptions = initialZone && !zones.includes(initialZone) ? [initialZone, ...zones] : zones;

  return (
    <form
      id="settings"
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setMessage(null);
        const homeState = String(f.get("homeState") ?? "");
        const timeZone = String(f.get("timeZone") ?? "");
        const res = await run(() => api<ProfileResponse>("PATCH", API_V1.profile, { homeState: homeState || null, timeZone: timeZone || null }));
        if (res) {
          setMessage("Settings saved.");
          router.refresh();
        }
      }}
    >
      <h2 className="text-lg font-semibold">Settings</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Your state is used to show which platforms say they are available where you live. Your time zone is used to
        show reset times. Neither is shared with operators.
      </p>
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      {message && <FormMessage kind="success">{message}</FormMessage>}
      <label className="block space-y-1">
        <span className="block text-sm font-medium">Home state</span>
        <select name="homeState" defaultValue={props.homeState ?? ""} className={selectCls}>
          <option value="">Not set</option>
          {props.states.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </select>
        {state.fields.homeState && <span className="text-sm text-red-700 dark:text-red-400">{state.fields.homeState}</span>}
      </label>
      <label className="block space-y-1">
        <span className="block text-sm font-medium">Time zone</span>
        <select name="timeZone" defaultValue={initialZone} className={selectCls} suppressHydrationWarning>
          <option value="">Not set</option>
          {zoneOptions.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
        {state.fields.timeZone && <span className="text-sm text-red-700 dark:text-red-400">{state.fields.timeZone}</span>}
      </label>
      <SubmitButton pending={state.pending}>Save settings</SubmitButton>
    </form>
  );
}
