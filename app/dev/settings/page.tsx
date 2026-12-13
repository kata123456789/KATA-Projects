import { notFound } from "next/navigation";
import { StudentAreaShell } from "@/components/layout/StudentAreaNav";
import { AccountSettingsForm } from "@/components/auth/AccountSettingsForm";

export default function SettingsLayoutPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <StudentAreaShell current="/settings" displayName="" title="Account Settings" description="Manage your public name and sign-in details.">
    <AccountSettingsForm displayName="" email="student@example.test" />
  </StudentAreaShell>;
}
