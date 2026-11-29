import { useEffect, useState } from 'react'
import { onAuthStateChanged, User } from 'firebase/auth'
import { auth } from '../firebase'

// The administrator: the only account with access to the admin tools
// (/preparar and whatever comes next). The email itself is NOT in the code —
// only its SHA-256 fingerprint, so it can't be read from the app's source.
// The account must be signed in with Google and have a verified email.

const ADMIN_EMAIL_SHA256 = ['588f1782c4ddce68a58a59cc9f73d6bb3123f7a2d6c16b3b466bd2dc237e6954']

async function sha256(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function isAdmin(user: User | null | undefined = auth.currentUser): Promise<boolean> {
  if (!user?.email || !user.emailVerified) return false
  return ADMIN_EMAIL_SHA256.includes(await sha256(user.email.trim().toLowerCase()))
}

/** null while checking, then true/false (follows sign-in and sign-out). */
export function useIsAdmin(): boolean | null {
  const [admin, setAdmin] = useState<boolean | null>(null)
  useEffect(() => onAuthStateChanged(auth, (u) => { setAdmin(null); isAdmin(u).then(setAdmin, () => setAdmin(false)) }), [])
  return admin
}
