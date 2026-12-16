"use client";

import { useState } from "react";
import { API_V1, type OkResponse } from "@/contracts/v1";
import { Field, FormMessage, SubmitButton } from "@/components/form";
import { useApiForm } from "@/components/use-api-form";
import { api } from "@/lib/api-client";

export function ForgotPasswordForm() {
  const { state, run } = useApiForm();
  const [sent, setSent] = useState(false);
  if (sent) {
    return (
      <FormMessage kind="success">
        If an account exists for that email, we sent a link to reset the password. The link works for 1 hour.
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
          api<OkResponse>("POST", API_V1.passwordResetRequest, { email: String(f.get("email") ?? "") }),
        );
        if (ok) setSent(true);
      }}
    >
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <Field label="Email" name="email" type="email" autoComplete="email" error={state.fields.email} />
      <SubmitButton pending={state.pending}>Send reset link</SubmitButton>
    </form>
  );
}
