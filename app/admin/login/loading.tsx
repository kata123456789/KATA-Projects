import { AuthForm } from "@/components/auth/AuthForm";
// The sign-in page itself, held inert while the server checks for an existing admin session.
export default function Loading() { return <div inert><AuthForm mode="admin-login" next="/admin/reviews" /></div>; }
