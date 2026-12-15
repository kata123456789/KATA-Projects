"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { changeAccountPassword, saveDisplayName, type SettingsState } from "@/app/actions/settings";

function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="settings-submit">{pending ? "Please wait…" : children}</button>;
}

/** Public display name. Refreshes the page data on save so the header account menu shows the new name. */
export function DisplayNameSettings({ displayName, idPrefix = "settings" }: { displayName: string; idPrefix?: string }) {
  const [nameState, nameAction] = useActionState(saveDisplayName, {} as SettingsState);
  const router = useRouter();
  useEffect(() => { if (nameState.success) router.refresh(); }, [nameState, router]);

  return <section className="settings-section" aria-labelledby={`${idPrefix}-public-name`}>
    <h2 id={`${idPrefix}-public-name`}>Public name</h2>
    <p>Your display name or pseudonym may be used when you submit a project. Published projects keep the author name approved with that version.</p>
    <form action={nameAction} className="settings-form">
      <label htmlFor={`${idPrefix}-display-name`}>Display name <span>(optional)</span></label>
      <input id={`${idPrefix}-display-name`} name="displayName" type="text" maxLength={60} defaultValue={nameState.displayName ?? displayName} key={nameState.displayName ?? displayName} autoComplete="nickname" aria-describedby={`${idPrefix}-name-hint`} className="settings-input" />
      <p id={`${idPrefix}-name-hint`} className="settings-hint">Up to 60 characters. Leave blank to remove your profile display name.</p>
      {nameState.error && <p role="alert" className="settings-error">{nameState.error}</p>}
      {nameState.success && <p role="status" className="settings-success">{nameState.success}</p>}
      <Submit>Save display name</Submit>
    </form>
  </section>;
}

export function PasswordSettings({ email, idPrefix = "settings" }: { email: string; idPrefix?: string }) {
  const [passwordState, passwordAction] = useActionState(changeAccountPassword, {} as SettingsState);

  return <section className="settings-section" aria-labelledby={`${idPrefix}-security`}>
    <h2 id={`${idPrefix}-security`}>Sign-in and password</h2>
    <p>Your email is used for sign-in and is not displayed as a project author name.</p>
    <p className="settings-email"><span>Email</span><strong>{email}</strong></p>
    <form action={passwordAction} className="settings-form">
      <label htmlFor={`${idPrefix}-current-password`}>Current password</label>
      <input id={`${idPrefix}-current-password`} name="currentPassword" type="password" autoComplete="current-password" required className="settings-input" />
      <label htmlFor={`${idPrefix}-new-password`}>New password</label>
      <input id={`${idPrefix}-new-password`} name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="settings-input" />
      <label htmlFor={`${idPrefix}-confirm-password`}>Confirm new password</label>
      <input id={`${idPrefix}-confirm-password`} name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="settings-input" />
      {passwordState.error && <p role="alert" className="settings-error">{passwordState.error}</p>}
      {passwordState.success && <p role="status" className="settings-success">{passwordState.success}</p>}
      <Submit>Change password</Submit>
    </form>
    <Link href="/forgot-password" className="settings-text-link">Forgot your current password?</Link>
  </section>;
}

type SettingsTab = "profile" | "password";

const tabIcons: Record<SettingsTab, ReactNode> = {
  profile: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
  password: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
};

/**
 * Settings as one two-pane panel: section tabs on the left, the section on the right.
 * The same panel is the account menu's modal and the `/settings` page, so both layers
 * look and behave the same. Both sections stay mounted so typing survives switching.
 */
export function AccountSettingsForm({ displayName, email, idPrefix = "settings", titleId, onClose }: {
  displayName: string;
  email: string;
  idPrefix?: string;
  /** Lets a surrounding dialog label itself with the panel heading. */
  titleId?: string;
  /** Shown as a close button when the panel is in a modal. */
  onClose?: () => void;
}) {
  const [tab, setTab] = useState<SettingsTab>("profile");
  const tabs: { id: SettingsTab; label: string }[] = [{ id: "profile", label: "Profile" }, { id: "password", label: "Password" }];
  const heading = titleId ?? `${idPrefix}-title`;

  return <div className="settings-panel">
    <aside className="settings-panel-sidebar">
      <h1 id={heading} className="settings-panel-title">Settings</h1>
      <div role="tablist" aria-label="Settings sections" aria-orientation="vertical" className="settings-panel-tabs">
        {tabs.map(item => <button key={item.id} type="button" role="tab" id={`${idPrefix}-tab-${item.id}`} aria-selected={tab === item.id} aria-controls={`${idPrefix}-panel-${item.id}`} onClick={() => setTab(item.id)} className="settings-panel-tab">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{tabIcons[item.id]}</svg>
          <span>{item.label}</span>
        </button>)}
      </div>
      <p className="settings-panel-note">See <Link href="/privacy">Privacy</Link> for how account data is used.</p>
    </aside>
    <div className="settings-panel-body">
      {onClose && <button type="button" aria-label="Close settings" onClick={onClose} className="settings-panel-close">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>}
      <div role="tabpanel" id={`${idPrefix}-panel-profile`} aria-labelledby={`${idPrefix}-tab-profile`} hidden={tab !== "profile"} className="settings-content">
        <DisplayNameSettings displayName={displayName} idPrefix={idPrefix} />
      </div>
      <div role="tabpanel" id={`${idPrefix}-panel-password`} aria-labelledby={`${idPrefix}-tab-password`} hidden={tab !== "password"} className="settings-content">
        <PasswordSettings email={email} idPrefix={idPrefix} />
      </div>
    </div>
  </div>;
}
