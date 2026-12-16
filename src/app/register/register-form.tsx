"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_V1, type UserResponse } from "@/contracts/v1";
import { Field, FormMessage, SubmitButton } from "@/components/form";
import { useApiForm } from "@/components/use-api-form";
import { api } from "@/lib/api-client";
import { PASSWORD_MIN_LENGTH } from "@/modules/auth/domain/validation";

export function RegisterForm() {
  const { state, run } = useApiForm();
  const router = useRouter();
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const ok = await run(() =>
          api<UserResponse>("POST", API_V1.register, {
            email: String(f.get("email") ?? ""),
            password: String(f.get("password") ?? ""),
            ageConfirmed: f.get("ageConfirmed") === "on",
          }),
        );
        if (ok) {
          router.push("/account");
          router.refresh();
        }
      }}
    >
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <Field label="Email" name="email" type="email" autoComplete="email" error={state.fields.email} />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={state.fields.password}
      />
      <div className="space-y-1">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="ageConfirmed" className="mt-1 h-4 w-4" />
          <span>I am at least 18 years old.</span>
        </label>
        {state.fields.ageConfirmed && (
          <p className="text-sm text-red-700 dark:text-red-400">{state.fields.ageConfirmed}</p>
        )}
      </div>
      <SubmitButton pending={state.pending}>Create account</SubmitButton>
      <p className="text-sm">
        Already have an account? <Link href="/login" className="underline">Sign in</Link>
      </p>
    </form>
  );
}
