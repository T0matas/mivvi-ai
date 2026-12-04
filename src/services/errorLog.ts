import { addDoc, collection } from 'firebase/firestore'
import { auth, db } from '../firebase'

// Errors that happen on students' devices are saved (errors/{id}) so the
// administrator can see them in /admin → Erros. At most a few per visit and
// never the same one twice, so it can't flood the database. No personal data:
// only the message, where it happened and the browser. Only from signed-in
// students (the rules refuse anonymous writes, so nobody can flood it).

const MAX_PER_VISIT = 5
const sent = new Set<string>()

export function logError(message: string, stack?: string) {
  const msg = String(message || '').slice(0, 600)
  if (!msg || !auth.currentUser || sent.size >= MAX_PER_VISIT || sent.has(msg)) return
  // Noise from browser extensions and network blips isn't the app's fault.
  if (/ResizeObserver loop|Script error\.?$|chrome-extension:|moz-extension:|Load failed|Failed to fetch|NetworkError/i.test(msg + (stack || ''))) return
  sent.add(msg)
  addDoc(collection(db, 'errors'), {
    message: msg,
    stack: String(stack || '').slice(0, 2000),
    url: location.pathname.slice(0, 120),
    at: Date.now(),
    agent: navigator.userAgent.slice(0, 160),
    uid: auth.currentUser.uid,
  }).catch(() => { /* offline: never mind */ })
}

/** Listens for uncaught errors and rejected promises (call once at start-up). */
export function startErrorLog() {
  if (import.meta.env.DEV) return // only real students' errors
  window.addEventListener('error', (e) => logError(e.message, e.error?.stack))
  window.addEventListener('unhandledrejection', (e) => {
    const r: any = e.reason
    logError(r?.message || String(r), r?.stack)
  })
}
