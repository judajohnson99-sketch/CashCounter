"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { API_V1, type OkResponse, type UserResponse } from "@/contracts/v1";
import { Field, FormMessage, SubmitButton } from "@/components/form";
import { useApiForm } from "@/components/use-api-form";
import { api } from "@/lib/api-client";
import { PASSWORD_MIN_LENGTH } from "@/modules/auth/domain/validation";

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const { state, run } = useApiForm();
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        setMessage(null);
        const res = await run(() =>
          api<UserResponse>("PATCH", API_V1.accountEmail, {
            newEmail: String(f.get("newEmail") ?? ""),
            currentPassword: String(f.get("currentPassword") ?? ""),
          }),
        );
        if (res) {
          form.reset();
          setMessage(`Email changed to ${res.user.email}. Other devices were signed out.`);
          router.refresh();
        }
      }}
    >
      <h2 className="text-lg font-semibold">Change email</h2>
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      {message && <FormMessage kind="success">{message}</FormMessage>}
      <Field label="New email" name="newEmail" type="email" autoComplete="email" defaultValue={currentEmail} error={state.fields.newEmail} />
      <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" error={state.fields.currentPassword} />
      <SubmitButton pending={state.pending}>Change email</SubmitButton>
    </form>
  );
}

export function ChangePasswordForm() {
  const { state, run } = useApiForm();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        setMessage(null);
        const res = await run(() =>
          api<UserResponse>("PATCH", API_V1.accountPassword, {
            currentPassword: String(f.get("currentPassword") ?? ""),
            newPassword: String(f.get("newPassword") ?? ""),
          }),
        );
        if (res) {
          form.reset();
          setMessage("Password changed. All other devices were signed out.");
        }
      }}
    >
      <h2 className="text-lg font-semibold">Change password</h2>
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      {message && <FormMessage kind="success">{message}</FormMessage>}
      <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" error={state.fields.currentPassword} />
      <Field
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={state.fields.newPassword}
      />
      <SubmitButton pending={state.pending}>Change password</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const { state, run } = useApiForm();
  const router = useRouter();
  return (
    <form
      noValidate
      className="space-y-4 rounded-md border border-red-300 p-4 dark:border-red-900"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const res = await run(() =>
          api<OkResponse>("DELETE", API_V1.account, {
            currentPassword: String(f.get("currentPassword") ?? ""),
            confirm: String(f.get("confirm") ?? ""),
          }),
        );
        if (res) {
          router.push("/");
          router.refresh();
        }
      }}
    >
      <h2 className="text-lg font-semibold text-red-800 dark:text-red-300">Delete account</h2>
      <p className="text-sm">This permanently deletes your account and everything stored with it. It cannot be undone.</p>
      {state.error && <FormMessage kind="error">{state.error}</FormMessage>}
      <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" error={state.fields.currentPassword} />
      <Field label='Type "DELETE" to confirm' name="confirm" autoComplete="off" error={state.fields.confirm} />
      <SubmitButton pending={state.pending} danger>
        Delete my account
      </SubmitButton>
    </form>
  );
}
