import { useEffect, useState } from 'react'
import { doc, getDoc, setDoc, arrayUnion } from 'firebase/firestore'
import { getMessaging, getToken, isSupported } from 'firebase/messaging'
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
  await setDoc(doc(db, 'users', uid), { push: { enabled: true, tokens: arrayUnion(token), lastActive: Date.now() } }, { merge: true })
  syncReviewDue()
  return true
}

export async function disableReminders() {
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

/** Keeps the due date up to date whenever the review box changes. */
export function startReminderSync() {
  let t = 0
  window.addEventListener('mivvi-review', () => { clearTimeout(t); t = window.setTimeout(syncReviewDue, 2000) })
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
