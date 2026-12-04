import { createPublicKey, createVerify } from 'node:crypto';

// Checks a Firebase sign-in token (the ID token the app gets from Firebase
// Auth) without the Admin SDK: the token is a JWT signed by Google, so we
// verify its signature with Google's public certificates and check who issued
// it, for which project, and that it hasn't expired. Returns the user's uid,
// or null when the token isn't valid.

export const FIREBASE_PROJECT_ID = 'mivvi-app';
const CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let certs = null; // { kid: PEM }
let certsUntil = 0;

async function getCerts(fetchImpl, force = false) {
  if (!force && certs && Date.now() < certsUntil) return certs;
  const res = await fetchImpl(CERTS_URL);
  if (!res.ok) throw new Error('certs ' + res.status);
  const maxAge = Number((res.headers.get('cache-control') || '').match(/max-age=(\d+)/)?.[1]) || 3600;
  certs = await res.json();
  certsUntil = Date.now() + maxAge * 1000;
  return certs;
}

const b64url = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

export async function verifyFirebaseToken(token, opts = {}) {
  return (await verifyFirebaseUser(token, opts))?.uid || null;
}

let lastRefetch = 0;

/** Like verifyFirebaseToken, but also says whether it's a real account (verified email, not anonymous). */
export async function verifyFirebaseUser(token, { projectId = FIREBASE_PROJECT_ID, fetchImpl = globalThis.fetch } = {}) {
  try {
    const [h, p, sig] = String(token || '').split('.');
    if (!h || !p || !sig) return null;
    const header = JSON.parse(b64url(h).toString('utf8'));
    const payload = JSON.parse(b64url(p).toString('utf8'));
    if (header.alg !== 'RS256' || !header.kid) return null;
    const now = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || payload.exp <= now || payload.iat > now + 300) return null;
    let pem = (await getCerts(fetchImpl))[header.kid];
    // Google rotates its keys: an unknown key id means fetching them again (at most once a minute).
    if (!pem && Date.now() - lastRefetch > 60000) { lastRefetch = Date.now(); pem = (await getCerts(fetchImpl, true))[header.kid]; }
    if (!pem) return null;
    const ok = createVerify('RSA-SHA256').update(`${h}.${p}`).verify(createPublicKey(pem), b64url(sig));
    if (!ok) return null;
    const provider = payload.firebase?.sign_in_provider || '';
    return { uid: payload.sub, verified: payload.email_verified === true && provider !== 'anonymous' };
  } catch {
    return null;
  }
}

/** The caller's IP (Vercel/proxies put the real one first in x-forwarded-for). */
export function clientIp(req) {
  const fwd = req.headers?.['x-forwarded-for'];
  return (typeof fwd === 'string' && fwd.split(',')[0].trim()) || req.headers?.['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
}
