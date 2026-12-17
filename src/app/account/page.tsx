import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { getProfile } from "@/modules/tracking/service";
import { getCurrentUser } from "@/server/current-user";
import { listJurisdictions } from "@/server/page-viewer";
import { ChangeEmailForm, ChangePasswordForm, DeleteAccountForm } from "./account-forms";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [profile, states] = await Promise.all([getProfile(getDb(), user.id), listJurisdictions()]);
  return (
    <section className="mx-auto max-w-md space-y-10">
      <div>
        <h1 className="text-2xl font-semibold">Account</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Signed in as <span data-testid="account-email">{user.email}</span>
        </p>
      </div>
      <ProfileForm states={states} homeState={profile.homeState} timeZone={profile.timeZone} />
      <ChangeEmailForm currentEmail={user.email} />
      <ChangePasswordForm />
      <aside className="rounded-md border border-slate-200 p-4 text-sm dark:border-slate-800">
        <h2 className="font-semibold">Responsible use</h2>
        <p className="mt-1">
          Promotional rewards are optional. Never play to meet a playthrough requirement. If gambling is a problem,
          call the National Problem Gambling Helpline at <a href="tel:18004262537" className="underline">1-800-GAMBLER</a>.
        </p>
      </aside>
      <DeleteAccountForm />
    </section>
  );
}
