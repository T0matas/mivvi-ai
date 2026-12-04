import { useEffect, useMemo, useRef, useState } from 'react'
import { onAuthStateChanged, User } from 'firebase/auth'
import { auth } from '../firebase'
import { Friendship, PublicProfile, subscribeFriendships, subscribeProfile, subscribeChats, subscribeGroups, ChatSummary, GroupInfo, isUnread, markDelivered, groupRef } from './social'

/** The signed-in Firebase user, kept up to date. */
export function useAuthUser() {
  const [user, setUser] = useState<User | null>(auth.currentUser)
  useEffect(() => onAuthStateChanged(auth, setUser), [])
  return user
}

export interface FriendView {
  friendship: Friendship
  uid: string
  name: string
  profile: PublicProfile | null
}

/** Friends, requests and chats of the signed-in student, live. */
export function useSocial(uid?: string | null) {
  const [friendships, setFriendships] = useState<Friendship[]>([])
  const [profiles, setProfiles] = useState<Record<string, PublicProfile | null>>({})
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [groups, setGroups] = useState<GroupInfo[]>([])
  const [error, setError] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setFriendships([]); setChats([]); setGroups([]); setLoaded(false); setError(false)
    if (!uid) return
    const a = subscribeFriendships(uid, (l) => { setFriendships(l); setLoaded(true); setError(false) }, () => { setError(true); setLoaded(true) })
    const b = subscribeChats(uid, setChats)
    const c = subscribeGroups(uid, setGroups)
    return () => { a(); b(); c() }
  }, [uid])

  // New messages reached this device: tell the sender ("Entregue").
  const deliveredFor = useRef<Record<string, number>>({})
  useEffect(() => {
    if (!uid) return
    const all: [ChatSummary, 'chats' | 'groups'][] = [...chats.map((c) => [c, 'chats'] as [ChatSummary, 'chats']), ...groups.map((g) => [g, 'groups'] as [ChatSummary, 'groups'])]
    for (const [c, col] of all) {
      if (!c.lastAt || c.lastFrom === uid) continue
      if ((c.delivered?.[uid] || 0) >= c.lastAt || deliveredFor.current[col + c.id] === c.lastAt) continue
      deliveredFor.current[col + c.id] = c.lastAt
      markDelivered(col === 'groups' ? groupRef(c.id) : { col: 'chats', id: c.id }, c, uid)
    }
  }, [chats, groups, uid])

  // Live public cards of everyone in the list (names, online status).
  const others = useMemo(() => [...new Set(friendships.map((f) => f.users.find((u) => u !== uid)!).filter(Boolean))].sort(), [friendships, uid])
  const key = others.join(',')
  useEffect(() => {
    // A friend's "still here" heartbeat (only lastSeen moving on by a minute or so) doesn't re-render everything.
    const sameButHeartbeat = (a: PublicProfile | null | undefined, b: PublicProfile | null) => {
      if (!a || !b) return false
      const { lastSeen: la = 0, ...ra } = a
      const { lastSeen: lb = 0, ...rb } = b
      return JSON.stringify(ra) === JSON.stringify(rb) && lb - la < 90000
    }
    const subs = others.map((o) => subscribeProfile(o, (p) => setProfiles((prev) => (sameButHeartbeat(prev[o], p) ? prev : { ...prev, [o]: p }))))
    return () => subs.forEach((s) => s())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const view = (f: Friendship): FriendView => {
    const other = f.users.find((u) => u !== uid)!
    const profile = profiles[other] || null
    return { friendship: f, uid: other, profile, name: profile?.name || (f.from === other ? f.fromName : f.toName) || 'Amigo' }
  }

  const { friends, incoming, outgoing } = useMemo(() => ({
    friends: friendships.filter((f) => f.status === 'accepted').map(view).sort((a, b) => a.name.localeCompare(b.name)),
    incoming: friendships.filter((f) => f.status === 'pending' && f.to === uid).map(view),
    outgoing: friendships.filter((f) => f.status === 'pending' && f.from === uid).map(view),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [friendships, profiles, uid])
  const unread = uid ? chats.filter((c) => isUnread(c, uid) && friends.some((f) => c.users.includes(f.uid))).length + groups.filter((g) => isUnread(g, uid)).length : 0

  return { friends, incoming, outgoing, chats, groups, unread, loaded, error }
}
