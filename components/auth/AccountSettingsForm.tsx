"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { changeAccountPassword, saveDisplayName, type SettingsState } from "@/app/actions/settings";
import { logOut } from "@/app/actions/auth";

function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="settings-submit">{pending ? "Please wait…" : children}</button>;
}

export function AccountSettingsForm({ displayName, email }: { displayName: string; email: string }) {
  const [nameState, nameAction] = useActionState(saveDisplayName, {} as SettingsState);
  const [passwordState, passwordAction] = useActionState(changeAccountPassword, {} as SettingsState);

  return <div className="settings-content">
    <section className="settings-section" aria-labelledby="settings-public-name">
      <h2 id="settings-public-name">Public name</h2>
      <p>Your display name or pseudonym may be used when you submit a project. Published projects keep the author name approved with that version.</p>
      <form action={nameAction} className="settings-form">
        <label htmlFor="settings-display-name">Display name <span>(optional)</span></label>
        <input id="settings-display-name" name="displayName" type="text" maxLength={60} defaultValue={nameState.displayName ?? displayName} key={nameState.displayName ?? displayName} autoComplete="nickname" aria-describedby="settings-name-hint" className="settings-input" />
        <p id="settings-name-hint" className="settings-hint">Up to 60 characters. Leave blank to remove your profile display name.</p>
        {nameState.error && <p role="alert" className="settings-error">{nameState.error}</p>}
        {nameState.success && <p role="status" className="settings-success">{nameState.success}</p>}
        <Submit>Save display name</Submit>
      </form>
    </section>

    <section className="settings-section" aria-labelledby="settings-security">
      <h2 id="settings-security">Sign-in and password</h2>
      <p>Your email is used for sign-in and is not displayed as a project author name.</p>
      <p className="settings-email"><span>Email</span><strong>{email}</strong></p>
      <form action={passwordAction} className="settings-form">
        <label htmlFor="settings-current-password">Current password</label>
        <input id="settings-current-password" name="currentPassword" type="password" autoComplete="current-password" required className="settings-input" />
        <label htmlFor="settings-new-password">New password</label>
        <input id="settings-new-password" name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="settings-input" />
        <label htmlFor="settings-confirm-password">Confirm new password</label>
        <input id="settings-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="settings-input" />
        {passwordState.error && <p role="alert" className="settings-error">{passwordState.error}</p>}
        {passwordState.success && <p role="status" className="settings-success">{passwordState.success}</p>}
        <Submit>Change password</Submit>
      </form>
      <Link href="/forgot-password" className="settings-text-link">Forgot your current password?</Link>
    </section>

    <section className="settings-section settings-last" aria-labelledby="settings-session">
      <h2 id="settings-session">Session</h2>
      <form action={logOut}><button type="submit" className="settings-signout">Log out</button></form>
      <p>For information about account data, see <Link href="/privacy" className="settings-text-link">Privacy</Link>.</p>
    </section>
  </div>;
}
