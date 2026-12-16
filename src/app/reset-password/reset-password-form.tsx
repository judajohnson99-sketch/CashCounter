"use client";

import Link from "next/link";
import { useState } from "react";
import { API_V1, type OkResponse } from "@/contracts/v1";
import { Field, FormMessage, SubmitButton } from "@/components/form";
import { useApiForm } from "@/components/use-api-form";
import { api } from "@/lib/api-client";
import { PASSWORD_MIN_LENGTH } from "@/modules/auth/domain/validation";

export function ResetPasswordForm({ token }: { token: string }) {
  const { state, run } = useApiForm();
  const [done, setDone] = useState(false);
  if (!token) return <FormMessage kind="error">This reset link is missing its token. Request a new link.</FormMessage>;
  if (done) {
    return (
      <FormMessage kind="success">
        Your password was changed and all devices were signed out. <Link href="/login" className="underline">Sign in</Link>
      </FormMessage>
    );
  }
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const ok = await run(() =>
          api<OkResponse>("POST", API_V1.passwordResetConfirm, { token, newPassword: String(f.get("newPassword") ?? "") }),
        );
        if (ok) setDone(true);
      }}
    >
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <Field
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={state.fields.newPassword}
      />
      <SubmitButton pending={state.pending}>Set new password</SubmitButton>
    </form>
  );
}
