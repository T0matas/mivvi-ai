// Vercel Cron (see vercel.json): once a day, sends the reminders.
// Every student with reminders on (users/{uid}.push.enabled) who hasn't opened
// or used the app for 3 days gets a notification on each of their devices
// through Firebase Cloud Messaging — at most once every 3 days. Needs two env vars on Vercel:
//   FIREBASE_SERVICE_ACCOUNT — the JSON of a service account key (Firebase
//     console → Project settings → Service accounts → Generate new private key)
//   CRON_SECRET — any long random text; Vercel sends it so only the cron can call this.
import { createSign } from 'node:crypto'

const PROJECT = 'mivvi-app'

async function googleToken(sa) {
  const now = Math.floor(Date.now() / 1000)
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const head = b64({ alg: 'RS256', typ: 'JWT' })
  const body = b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })
  const sig = createSign('RSA-SHA256').update(`${head}.${body}`).sign(sa.private_key, 'base64url')
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` }) })
  const j = await r.json()
  if (!j.access_token) throw new Error('google token: ' + JSON.stringify(j).slice(0, 200))
  return j.access_token
}

/** Firestore REST value → plain JS (only what we need). */
const val = (v) => v == null ? undefined : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, val(x)]))
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(val) : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue
    : 'booleanValue' in v ? v.booleanValue : 'stringValue' in v ? v.stringValue : undefined

export default async function handler(req, res) {
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({ error: 'not allowed' })
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return res.status(200).json({ skipped: 'FIREBASE_SERVICE_ACCOUNT not set' })
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  const token = await googleToken(sa)
  const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

  // Students with reminders on.
  const q = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`, { method: 'POST', headers: auth,
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'users' }], where: { fieldFilter: { field: { fieldPath: 'push.enabled' }, op: 'EQUAL', value: { booleanValue: true } } }, limit: 5000 } }) })
  const rows = (await q.json()).filter((r) => r.document)
  const now = Date.now()
  let sent = 0, removed = 0
  for (const r of rows) {
    const push = val(r.document.fields.push) || {}
    // Only after 3 days without opening or using the app, and at most once every 3 days.
    const DAYS3 = 3 * 86400000
    const inactive = !push.lastActive || now - push.lastActive >= DAYS3
    const nudgedRecently = push.lastNudge && now - push.lastNudge < DAYS3
    if (!inactive || nudgedRecently) continue
    const due = push.reviewDueAt && push.reviewDueAt <= now
    const message = due
      ? { title: 'Tens perguntas à tua espera 🧠', body: 'Há 3 dias que não passas pelo Mivvi. Bora rever uns minutos?' }
      : { title: 'O Mivvi tem saudades 🐱', body: 'Há 3 dias que não estudas. Bora fazer uma lição rápida?' }
    const keep = []
    for (const t of push.tokens || []) {
      const s = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, { method: 'POST', headers: auth,
        body: JSON.stringify({ message: { token: t, notification: message, data: { url: due ? '/dashboard' : '/dashboard' }, webpush: { fcm_options: { link: '/dashboard' } } } }) })
      if (s.ok) { sent++; keep.push(t) } else if (s.status === 404 || s.status === 400) removed++ // the device unsubscribed
      else keep.push(t)
    }
    // Remember the nudge (so it's not repeated for 3 days) and forget devices that no longer exist.
    await fetch(`https://firestore.googleapis.com/v1/${r.document.name}?updateMask.fieldPaths=push.tokens&updateMask.fieldPaths=push.lastNudge`, { method: 'PATCH', headers: auth,
      body: JSON.stringify({ fields: { push: { mapValue: { fields: { tokens: { arrayValue: { values: keep.map((x) => ({ stringValue: x })) } }, lastNudge: { integerValue: String(now) } } } } } }) })
  }
  return res.status(200).json({ students: rows.length, sent, removed })
}
