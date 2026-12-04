import { useEffect, useState } from 'react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { getMessaging, getToken, isSupported } from 'firebase/messaging'
import { onAuthStateChanged } from 'firebase/auth'
import { app, auth, db } from '../firebase'

// Lembretes: a daily notification ("Tens perguntas para rever hoje") sent by a
// scheduled job on the server (api/cron/reminders.js) through Firebase Cloud
// Messaging. The student turns them on in the Profile; this device's push
// token and the date their next review is due are saved in users/{uid}.push.
// Needs VITE_FIREBASE_VAPID_KEY (Firebase console → Cloud Messaging → Web push
// certificates); without it the switch doesn't show.

const VAPID = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined

export const remindersAvailable = () => !!VAPID && typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator

/** Asks permission, registers this device and turns reminders on. Returns false if not allowed. */
export async function enableReminders(): Promise<boolean> {
  const uid = auth.currentUser?.uid
  if (!uid || !remindersAvailable() || !(await isSupported())) return false
  if ((await Notification.requestPermission()) !== 'granted') return false
  // The installed app's service worker shows the notifications. In development
  // (or before it's registered) a small one that only handles reminders is used.
  if (!(await navigator.serviceWorker.getRegistration())) await navigator.serviceWorker.register('/push-handler.js')
  const reg = await navigator.serviceWorker.ready
  const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg })
  if (!token) return false
  // Keeps this device's token plus the 9 most recent others (old devices are dropped; the rules allow at most 20).
  const old: string[] = ((await getDoc(doc(db, 'users', uid))).data()?.push?.tokens || []).filter((t: unknown) => typeof t === 'string' && t !== token)
  await setDoc(doc(db, 'users', uid), { push: { enabled: true, tokens: [...old.slice(-9), token], lastActive: Date.now() } }, { merge: true })
  localStorage.setItem(WANTED, '1')
  syncReviewDue()
  return true
}

export async function disableReminders() {
  localStorage.setItem(WANTED, '0')
  const uid = auth.currentUser?.uid
  if (uid) await setDoc(doc(db, 'users', uid), { push: { enabled: false } }, { merge: true })
}

/** Tells the server when this student's next review is due (from the review box on this device). */
export function syncReviewDue() {
  const uid = auth.currentUser?.uid
  if (!uid) return
  let next = 0
  try {
    const items = JSON.parse(localStorage.getItem('mivvi_review_v1') || '[]') as { due: number }[]
    next = items.length ? Math.min(...items.map((i) => i.due)) : 0
  } catch { /* nothing to review */ }
  setDoc(doc(db, 'users', uid), { push: { reviewDueAt: next, lastActive: Date.now() } }, { merge: true }).catch(() => { /* offline */ })
}

/** A lesson or review was finished today: no reminder needed today. */
export function markStudied() {
  const uid = auth.currentUser?.uid
  if (uid) setDoc(doc(db, 'users', uid), { push: { lastStudied: Date.now(), lastActive: Date.now() } }, { merge: true }).catch(() => { /* offline */ })
}

const WANTED = 'mivvi_push_wanted'

/** The onboarding asks only if the browser can notify and the student hasn't answered yet. */
export const shouldAskNotifications = () => remindersAvailable() && Notification.permission === 'default'

/**
 * The onboarding's "Ativar notificações": the browser's permission prompt.
 * When allowed, reminders turn on by themselves as soon as the student is signed in.
 */
export async function askNotificationPermission(): Promise<boolean> {
  if (!remindersAvailable()) return false
  const ok = (await Notification.requestPermission()) === 'granted'
  localStorage.setItem(WANTED, ok ? '1' : '0')
  if (ok && auth.currentUser) enableReminders().catch(() => { /* tries again on next sign-in */ })
  return ok
}

/** Keeps the due date up to date whenever the review box changes. */
export function startReminderSync() {
  let t = 0
  window.addEventListener('mivvi-review', () => { clearTimeout(t); t = window.setTimeout(syncReviewDue, 2000) })
  // "Last time in the app": when it opens or comes back to the screen (at most once an hour).
  const seen = () => {
    const uid = auth.currentUser?.uid
    const last = Number(localStorage.getItem('mivvi_seen_at') || 0)
    if (!uid || Date.now() - last < 3600000) return
    localStorage.setItem('mivvi_seen_at', String(Date.now()))
    setDoc(doc(db, 'users', uid), { push: { lastActive: Date.now() } }, { merge: true }).catch(() => { /* offline */ })
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') seen() })
  // Allowed in the onboarding (or before): turn reminders on once signed in, without asking again.
  onAuthStateChanged(auth, (u) => {
    if (u) seen()
    if (u && remindersAvailable() && Notification.permission === 'granted' && localStorage.getItem(WANTED) === '1') {
      enableReminders().catch(() => { /* offline: next time */ })
    }
  })
}

/** Whether reminders are on for this account (null while checking). */
export function useRemindersOn(): [boolean | null, (v: boolean) => void] {
  const [on, setOn] = useState<boolean | null>(null)
  useEffect(() => {
    const uid = auth.currentUser?.uid
    if (!uid) { setOn(false); return }
    getDoc(doc(db, 'users', uid)).then((s) => setOn(!!s.data()?.push?.enabled && Notification.permission === 'granted'), () => setOn(false))
  }, [])
  return [on, setOn]
}
