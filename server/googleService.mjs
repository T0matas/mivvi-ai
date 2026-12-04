import { createSign, createHash } from 'node:crypto';

// Server-side access to Google APIs (Firestore REST, FCM) with the service
// account in FIREBASE_SERVICE_ACCOUNT. Used by the reminders cron and by the
// shared AI limit. The access token is kept for 50 minutes.

export const PROJECT = 'mivvi-app';
const SCOPES = 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging';

let cached = null; // { token, until }

export function serviceAccount() {
  try { return process.env.FIREBASE_SERVICE_ACCOUNT ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) : null; }
  catch { return null; }
}

export async function googleToken(sa = serviceAccount(), fetchImpl = globalThis.fetch) {
  if (!sa) throw new Error('FIREBASE_SERVICE_ACCOUNT not set');
  if (cached && Date.now() < cached.until) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = b64({ alg: 'RS256', typ: 'JWT' });
  const body = b64({ iss: sa.client_email, scope: SCOPES, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = createSign('RSA-SHA256').update(`${head}.${body}`).sign(sa.private_key, 'base64url');
  const r = await fetchImpl('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` }) });
  const j = await r.json();
  if (!j.access_token) throw new Error('google token: ' + String(j.error || r.status));
  cached = { token: j.access_token, until: Date.now() + 50 * 60000 };
  return j.access_token;
}

/**
 * A daily counter shared by every server instance (Firestore aiUsage/{who_day},
 * which the app itself can't read or write). Adds 1 and returns the new total,
 * or null when it can't be counted (no service account, network error) — then
 * only the per-instance limits apply.
 */
export async function countToday(who, fetchImpl = globalThis.fetch) {
  const sa = serviceAccount();
  if (!sa) return null;
  try {
    const token = await googleToken(sa, fetchImpl);
    const day = new Date().toISOString().slice(0, 10);
    const id = createHash('sha256').update(who).digest('hex').slice(0, 32) + '_' + day;
    const name = `projects/${PROJECT}/databases/(default)/documents/aiUsage/${id}`;
    const r = await fetchImpl(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:commit`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{ transform: { document: name, fieldTransforms: [
        { fieldPath: 'n', increment: { integerValue: '1' } },
        { fieldPath: 'at', setToServerValue: 'REQUEST_TIME' },
      ] } }] }),
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const v = j.writeResults?.[0]?.transformResults?.[0]?.integerValue;
    return v == null ? null : Number(v);
  } catch {
    return null;
  }
}
