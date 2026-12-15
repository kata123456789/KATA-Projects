import { notFound } from "next/navigation";
import { AccountSettingsForm } from "@/components/auth/AccountSettingsForm";

export default function SettingsLayoutPreview() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <div className="settings-page">
    <AccountSettingsForm displayName="" email="student@example.test" />
  </div>;
}
