import { useEffect, useState } from 'react'
import { addDoc, collection, doc, onSnapshot } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, db } from '../firebase'

// Chat safety: students report messages (chatReports), the administrator
// reviews them in /admin and can block an account (bans/{uid}). A blocked
// account can't send messages or friend requests (enforced by the Firestore
// rules); the app tells the student.

export type ChatReportReason = 'insult' | 'bullying' | 'inappropriate' | 'spam' | 'other'
export const CHAT_REPORT_REASONS: [ChatReportReason, string][] = [
  ['insult', 'Insultos ou linguagem ofensiva'],
  ['bullying', 'Bullying ou ameaças'],
  ['inappropriate', 'Conteúdo impróprio'],
  ['spam', 'Spam'],
  ['other', 'Outro motivo'],
]

export async function reportChatMessage(p: { about: string; aboutName: string; text: string; kind: string; path: string; reason: ChatReportReason; thread: string }) {
  const uid = auth.currentUser?.uid
  if (!uid || p.about === uid) return
  await addDoc(collection(db, 'chatReports'), { ...p, aboutName: p.aboutName.slice(0, 60), kind: p.kind.slice(0, 20), thread: p.thread.slice(0, 80), by: uid, at: Date.now() })
}

/** True when the signed-in account has been blocked from the chat. */
export function useBanned() {
  const [banned, setBanned] = useState(false)
  useEffect(() => {
    let stop = () => {}
    const off = onAuthStateChanged(auth, (u) => {
      stop()
      if (!u) { setBanned(false); return }
      stop = onSnapshot(doc(db, 'bans', u.uid), (s) => setBanned(s.exists()), () => setBanned(false))
    })
    return () => { off(); stop() }
  }, [])
  return banned
}
