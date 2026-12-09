const DEFAULT_RETURN_PATH = "/dashboard";

/** Accept only local, root-relative paths. Never pass an untrusted URL to redirect. */
export function safeReturnPath(value: unknown, fallback = DEFAULT_RETURN_PATH): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return fallback;
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return fallback;

  try {
    const url = new URL(value, "https://archive.invalid");
    if (url.origin !== "https://archive.invalid" || !url.pathname.startsWith("/")) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function loginReturnHref(value: unknown): string {
  return `/login?next=${encodeURIComponent(safeReturnPath(value))}`;
}

export const ADMIN_HOME = "/admin/reviews";

/** Admin return paths must stay inside the admin portal (never the login page or student routes). */
export function safeAdminReturnPath(value: unknown): string {
  const path = safeReturnPath(value, ADMIN_HOME);
  const pathname = path.split(/[?#]/)[0];
  if (!pathname.startsWith("/admin/") || pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return ADMIN_HOME;
  return path;
}

export function adminLoginHref(path: unknown): string {
  return `/admin/login?next=${encodeURIComponent(safeAdminReturnPath(path))}`;
}
