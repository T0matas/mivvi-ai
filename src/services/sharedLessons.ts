import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { Exercise, LessonTheory } from '../types'
import { getCachedPlan } from './lessonPlan'
import type { LessonRequest } from './aiService'

// Shared lessons: the first student to open a lesson (same subject, year,
// course, language, difficulty and lesson number) has it written by the AI;
// it's then saved in Firestore (lessons/{key}) and every other student gets the
// same class and exercises straight away, without spending AI quota.
//
// Reports: any student can report a question ("Reportar pergunta"). A report
// hides it at once for that student, and a question reported by 2 or more
// students is left out for everyone (reports/{lessonKey}__{question}__{uid}).

const HIDE_AFTER = 2

/** A short, stable fingerprint of a text (for ids). */
function hash(text: string) {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

const clean = (s: string) => s.replace(/[^a-zA-Z0-9_-]/g, '-')

/** The id shared by every student who opens this same lesson (null for practice/review). */
export function lessonKey(req: LessonRequest): string | null {
  const n = req.lessonId % 100
  if (req.lessonId >= 99990 || !n) return null
  const topic = getCachedPlan(req.subject, req.schoolYear, req.course)?.[n - 1]?.title || ''
  // v3: lessons with a matching photo in every part (v2 had drawings), so older shared ones are made again.
  return clean(`v3_${req.subject}_${req.schoolYear}_${req.course || '-'}_${req.language}_${req.difficulty || 'medium'}_L${n}_${hash(topic)}`)
}

export const questionId = (ex: Exercise) => hash(`${ex.question}|${ex.correctAnswer}`)

// ── Lessons ─────────────────────────────────────────────────────────────────

export interface SharedLesson { theory: LessonTheory; exercises: Exercise[] }

/** The shared version of this lesson, if someone already made it (gives up after 5 s). */
export async function getSharedLesson(req: LessonRequest): Promise<SharedLesson | null> {
  const key = lessonKey(req)
  if (!key) return null
  try {
    const snap = await Promise.race([getDoc(doc(db, 'lessons', key)), new Promise<null>((r) => setTimeout(() => r(null), 5000))])
    if (!snap || !snap.exists()) return null
    const data = snap.data() as SharedLesson
    if (!data.theory?.sections?.length || !Array.isArray(data.exercises) || data.exercises.length < 4) return null
    return { theory: data.theory, exercises: await withoutReported(key, data.exercises) }
  } catch {
    return null
  }
}

/** Saves a freshly written lesson for everyone (signed-in students only; the first one wins). */
export function saveSharedLesson(req: LessonRequest, theory: LessonTheory, exercises: Exercise[]) {
  const key = lessonKey(req)
  const uid = auth.currentUser?.uid
  if (!key || !uid || exercises.length < 4) return
  const data = JSON.parse(JSON.stringify({
    theory, exercises: exercises.slice(0, 15),
    subject: req.subject, year: req.schoolYear, course: req.course || null, language: req.language,
    lessonNumber: req.lessonId % 100, createdAt: Date.now(), by: uid,
  }))
  setDoc(doc(db, 'lessons', key), data).catch(() => { /* someone saved it first, or offline */ })
}

// ── Reports ─────────────────────────────────────────────────────────────────

export type ReportReason = 'wrong-answer' | 'confusing' | 'wrong-image' | 'other'
export const REPORT_REASONS: [ReportReason, string][] = [
  ['wrong-answer', 'A resposta certa está errada'],
  ['confusing', 'A pergunta é confusa'],
  ['wrong-image', 'A imagem não tem nada a ver'],
  ['other', 'Outro problema'],
]

const MINE = 'mivvi_reported_v1'
const myReports = (): string[] => { try { return JSON.parse(localStorage.getItem(MINE) || '[]') } catch { return [] } }

/** Reports a question: hidden for this student now; saved for everyone when signed in. */
export async function reportQuestion(key: string | null, ex: Exercise, reason: ReportReason) {
  const qid = questionId(ex)
  const mine = myReports()
  if (!mine.includes(qid)) localStorage.setItem(MINE, JSON.stringify([...mine, qid].slice(-500)))
  const uid = auth.currentUser?.uid
  if (!uid) return
  // One report per student per question, without showing who reported: the id ends with a fingerprint (SHA-256) of the account.
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(uid))
  const who = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  await setDoc(doc(db, 'reports', `${key || 'practice'}__${qid}__${who}`), {
    lessonKey: key || 'practice', questionId: qid, question: ex.question.slice(0, 400), correctAnswer: String(ex.correctAnswer).slice(0, 200),
    reason, createdAt: Date.now(),
  }).catch(() => { /* already reported by this student */ })
}

/** Drops the questions this student reported and the ones 2+ students reported. */
export async function withoutReported(key: string | null, list: Exercise[]): Promise<Exercise[]> {
  const mine = new Set(myReports())
  const counts = new Map<string, number>()
  if (key) {
    try {
      const snap = await getDocs(query(collection(db, 'reports'), where('lessonKey', '==', key)))
      snap.forEach((d) => { const q = d.data().questionId as string; counts.set(q, (counts.get(q) || 0) + 1) })
    } catch { /* offline: only this student's own reports apply */ }
  }
  return list.filter((ex) => { const q = questionId(ex); return !mine.has(q) && (counts.get(q) || 0) < HIDE_AFTER })
}
