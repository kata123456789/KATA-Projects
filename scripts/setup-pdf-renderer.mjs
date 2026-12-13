// One-time setup for PDF rebuilding (lib/media/pdf-rebuild.ts).
//
// Creates the persistent Vercel Sandbox that every PDF upload forks from: the
// default Ubuntu image plus Poppler (pdfinfo, pdftoppm). Networking is opened
// only while the package installs, then denied, and the sandbox is stopped so
// that its snapshot (which never expires) becomes the fork source.
//
// Usage (needs Vercel credentials, e.g. VERCEL_OIDC_TOKEN from `vercel env pull`):
//   node --env-file=.env.local scripts/setup-pdf-renderer.mjs [--replace]
//
// --replace deletes an existing renderer with the same name first; use it to
// pick up Poppler security updates.

import { Sandbox } from "@vercel/sandbox";

const name = process.env.PDF_RENDERER_SANDBOX || "zsa-pdf-renderer";
const replace = process.argv.includes("--replace");

async function run(sandbox, cmd, args, sudo = false) {
  const result = await sandbox.runCommand({ cmd, args, sudo, timeoutMs: 5 * 60_000 });
  if (result.exitCode !== 0) {
    throw new Error(`${cmd} ${args.join(" ")} failed (${result.exitCode}): ${(await result.stderr()).slice(-2000)}`);
  }
  return result.stdout();
}

let existing = null;
try { existing = await Sandbox.get({ name }); } catch { existing = null; }
if (existing && !replace) {
  console.error(`Sandbox "${name}" already exists. Re-run with --replace to rebuild it.`);
  process.exit(1);
}
if (existing) {
  await existing.delete({ deleteOrphanSnapshots: true });
  console.log(`Deleted existing sandbox "${name}".`);
}

const sandbox = await Sandbox.create({
  name,
  persistent: true,
  snapshotExpiration: 0,
  keepLastSnapshots: { count: 1, expiration: 0 },
  timeout: 15 * 60_000,
  networkPolicy: "allow-all",
  tags: { purpose: "pdf-renderer" },
});
try {
  await run(sandbox, "apt-get", ["update"], true);
  await run(sandbox, "apt-get", ["install", "-y", "--no-install-recommends", "poppler-utils"], true);
  const version = await sandbox.runCommand({ cmd: "pdftoppm", args: ["-v"], timeoutMs: 30_000 });
  console.log((await version.stderr()).trim() || (await version.stdout()).trim());
  await sandbox.update({ networkPolicy: "deny-all" });
  const stopped = await sandbox.stop();
  console.log(`Renderer "${name}" is ready${stopped.snapshot?.id ? ` (snapshot ${stopped.snapshot.id})` : ""}.`);
} catch (error) {
  await sandbox.delete({ deleteOrphanSnapshots: true }).catch(() => undefined);
  throw error;
}
