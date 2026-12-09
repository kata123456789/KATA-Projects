// Run only against the designated disposable Supabase project after setting
// SUPABASE_SECRET_KEY in ignored .env.local and starting the local Next server.
// Example command: node --env-file=.env.local tests/media-http-integration.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';

const projectRef = 'amnvfudtqdmuptrixbkq';
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;
const appUrl = process.env.MEDIA_TEST_APP_URL ?? 'http://127.0.0.1:3100';
assert.equal(new URL(supabaseUrl).hostname.split('.')[0], projectRef, 'Wrong Supabase project');
assert.ok(secret?.startsWith('sb_secret_'), 'Server secret key is required');
const admin = createClient(supabaseUrl, secret, { auth: { autoRefreshToken: false, persistSession: false } });
const createdUsers = [];
let projectId;
let revisionId;
let passed = 0;

function check(actual, expected, label) {
  assert.equal(actual, expected, label);
  passed++;
  process.stdout.write(`PASS ${label}\n`);
}

async function createTestUser(label) {
  const email = `zsa-media-${label}-${randomUUID()}@example.org`;
  const password = `${randomUUID()}Aa1!`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data?.user) throw new Error(`Could not create test user: ${error?.code ?? error?.message ?? 'unknown error'}`);
  createdUsers.push(data.user.id);
  return { id: data.user.id, email, password };
}

async function cookieFor(user) {
  const client = createClient(supabaseUrl, publishable, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw new Error(`Test sign-in failed: ${error.code ?? error.message}`);
  const ref = new URL(supabaseUrl).hostname.split('.')[0];
  const value = `base64-${Buffer.from(JSON.stringify(data.session)).toString('base64url')}`;
  return `sb-${ref}-auth-token=${encodeURIComponent(value)}`;
}

async function request(path, { cookie, method = 'GET', body, headers = {} } = {}) {
  return fetch(`${appUrl}${path}`, {
    method,
    headers: { ...(cookie ? { Cookie: cookie } : {}), ...(['POST', 'PATCH', 'DELETE'].includes(method) ? { Origin: appUrl } : {}), ...headers },
    body,
    redirect: 'manual',
    signal: AbortSignal.timeout(20_000),
  });
}

async function upload(cookie, file, replaceMediaId) {
  const form = new FormData();
  form.set('revisionId', revisionId);
  form.set('file', file);
  if (replaceMediaId) form.set('replaceMediaId', replaceMediaId);
  return request('/api/media/upload', { cookie, method: 'POST', body: form });
}

async function change(cookie, action, mediaId = null, extras = {}) {
  return request('/api/media/draft', { cookie, method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ revisionId, action, mediaId, ...extras }) });
}

try {
  const first = await createTestUser('a');
  const second = await createTestUser('b');
  const firstCookie = await cookieFor(first);
  const secondCookie = await cookieFor(second);
  projectId = randomUUID();
  revisionId = randomUUID();
  const project = await admin.from('projects').insert({ id: projectId, owner_id: first.id, slug: `zsa-media-test-${projectId}` });
  if (project.error) throw project.error;
  const revision = await admin.from('project_revisions').insert({ id: revisionId, project_id: projectId, revision_no: 1 });
  if (revision.error) throw revision.error;

  const imageBytes = await sharp({ create: { width: 4, height: 4, channels: 3, background: 'red' } }).jpeg().toBuffer();
  const image = () => new File([new Uint8Array(imageBytes)], 'test.jpg', { type: 'image/jpeg' });
  check((await upload(firstCookie, new File(['<svg/>'], 'bad.svg', { type: 'image/svg+xml' }))).status, 400, 'invalid image type rejected');
  check((await upload(firstCookie, new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.jpg', { type: 'image/jpeg' }))).status, 413, 'oversize image rejected');
  check((await upload(firstCookie, new File(['broken'], 'test.jpg', { type: 'image/jpeg' }))).status, 400, 'failed upload leaves draft available for retry');
  const deniedUpload = await upload(secondCookie, image());
  check(deniedUpload.status, 404, 'other student cannot upload to owner draft');
  const created = await upload(firstCookie, image());
  check(created.status, 201, 'owner uploads verified image');
  const payload = await created.json();
  assert.ok(payload.media?.id, 'Upload returned media ID');
  check('storage_key' in payload.media, false, 'upload response hides Storage key');
  const draftPath = `/api/media/draft?revisionId=${revisionId}`;
  check((await request(draftPath)).status, 401, 'guest cannot list private draft media');
  check((await request(draftPath, { cookie: secondCookie })).status, 404, 'other student cannot list private draft media');
  const refreshed = await request(draftPath, { cookie: firstCookie });
  check(refreshed.status, 200, 'owner reloads persisted draft media');
  check((await refreshed.json()).media[0].id, payload.media.id, 'reload uses database record, not object URL');
  check((await change(secondCookie, 'cover', payload.media.id)).status, 404, 'other student cannot select cover');
  check((await change(firstCookie, 'cover', payload.media.id)).status, 200, 'owner selects cover');
  check((await change(firstCookie, 'alt', payload.media.id, { altText: 'Prototype' })).status, 200, 'owner saves image description');
  const secondImage = await upload(firstCookie, image());
  check(secondImage.status, 201, 'owner adds a second image');
  const secondMedia = (await secondImage.json()).media;
  const reordered = await change(firstCookie, 'order', null, { order: [secondMedia.id, payload.media.id] });
  check(reordered.status, 200, 'owner reorders images');
  check((await reordered.json()).media.find(item => item.id === secondMedia.id).sort_order, 0, 'new order persists');
  const replaced = await upload(firstCookie, image(), payload.media.id);
  check(replaced.status, 201, 'cover replacement commits');
  const replacement = (await replaced.json()).media;
  check(replacement.is_cover, true, 'replacement preserves cover selection');
  const afterReplacement = await request(draftPath, { cookie: firstCookie });
  check((await afterReplacement.json()).media.some(item => item.id === payload.media.id), false, 'old cover metadata removed');
  for (let index = 0; index < 4; index++) check((await upload(firstCookie, image())).status, 201, `image ${index + 3} added within limit`);
  check((await upload(firstCookie, image())).status, 409, 'seventh image rejected');
  const mediaPath = `/api/media/${replacement.id}`;
  check((await request(mediaPath, { cookie: secondCookie })).status, 404, 'other student cannot download draft');
  check((await request(mediaPath)).status, 404, 'guest cannot download draft');
  const ownerDownload = await request(mediaPath, { cookie: firstCookie });
  check(ownerDownload.status, 200, 'owner downloads draft image');
  check(ownerDownload.headers.get('cache-control')?.includes('no-store'), true, 'private download is not cached');
  check((await request(mediaPath, { cookie: secondCookie, method: 'DELETE' })).status, 404, 'other student cannot delete draft image');
  check((await request(`/api/media/${replacement.id}`, { cookie: firstCookie, method: 'DELETE' })).status, 204, 'owner deletes cover image');
  const withoutCover = await request(draftPath, { cookie: firstCookie });
  check((await withoutCover.json()).media.some(item => item.is_cover), false, 'missing cover is allowed');
  check((await request(`/api/media/${secondMedia.id}`, { cookie: firstCookie, method: 'DELETE' })).status, 204, 'owner deletes another image');

  const pdf = new File(['%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF'], 'report.pdf', { type: 'application/pdf' });
  const pdfCreated = await upload(firstCookie, pdf);
  check(pdfCreated.status, 201, 'owner uploads PDF to quarantine');
  const pdfMedia = (await pdfCreated.json()).media;
  check(pdfMedia.validation_status, 'pending', 'PDF remains pending validation');
  check((await request(`/api/media/${pdfMedia.id}`)).status, 404, 'guest cannot download pending PDF');
  check((await request(`/api/media/${pdfMedia.id}`, { cookie: firstCookie, method: 'DELETE' })).status, 204, 'owner deletes pending PDF');
} finally {
  const cleanupFailures = [];
  if (revisionId) {
    const { data: leftovers, error: listError } = await admin.from('project_media').select('id, storage_key').eq('revision_id', revisionId);
    if (listError) cleanupFailures.push('list media');
    for (const item of leftovers ?? []) {
      if ((await admin.from('project_media').delete().eq('id', item.id)).error) cleanupFailures.push('delete media metadata');
      if ((await admin.storage.from('project-media').remove([item.storage_key])).error) cleanupFailures.push('delete object');
    }
    if ((await admin.from('project_revisions').delete().eq('id', revisionId)).error) cleanupFailures.push('delete revision');
  }
  if (projectId && (await admin.from('projects').delete().eq('id', projectId)).error) cleanupFailures.push('delete project');
  for (const id of createdUsers) {
    if ((await admin.auth.admin.deleteUser(id)).error) cleanupFailures.push('delete test user');
  }
  if (cleanupFailures.length) throw new Error(`Temporary test cleanup failed: ${cleanupFailures.join(', ')}`);
  process.stdout.write(`Completed ${passed} checks; temporary records removed.\n`);
}
