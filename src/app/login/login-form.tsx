"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_V1, type UserResponse } from "@/contracts/v1";
import { Field, FormMessage, SubmitButton } from "@/components/form";
import { useApiForm } from "@/components/use-api-form";
import { api } from "@/lib/api-client";

export function LoginForm() {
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
          api<UserResponse>("POST", API_V1.login, {
            email: String(f.get("email") ?? ""),
            password: String(f.get("password") ?? ""),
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
      <Field label="Password" name="password" type="password" autoComplete="current-password" error={state.fields.password} />
      <SubmitButton pending={state.pending}>Sign in</SubmitButton>
      <p className="flex justify-between text-sm">
        <Link href="/forgot-password" className="underline">Forgot password?</Link>
        <Link href="/register" className="underline">Create account</Link>
      </p>
    </form>
  );
}
