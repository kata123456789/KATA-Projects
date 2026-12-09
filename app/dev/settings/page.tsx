import Link from "next/link";
import { notFound } from "next/navigation";
import { AccountSettingsForm } from "@/components/auth/AccountSettingsForm";

export default function SettingsLayoutPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <div className="settings-page">
    <header className="settings-intro"><h1>Account Settings</h1><p>Manage your public name and sign-in details.</p></header>
    <nav className="dashboard-section-tabs settings-tabs" aria-label="Student area">
      <Link href="/dashboard">My Projects</Link><Link href="/dashboard/saved">Saved Projects</Link><Link href="/settings" aria-current="page">Settings</Link>
    </nav>
    <AccountSettingsForm displayName="" email="student@example.test" />
  </div>;
}
