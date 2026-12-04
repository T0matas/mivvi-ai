import { useEffect, useState } from 'react'
import { askKodu, KoduError } from './codevantumAI'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { courseInfo, subjectName, yearNumber } from '../data/ptCurriculum'
import { chosenModules } from '../data/profModules'

// The year's lesson plan of a subject. The server reads the official document
// (DGE Aprendizagens Essenciais for that subject and year, or the programme of
// the professional course) and the AI turns it into lessons in the same order:
// lesson 1 = the first content of the document. How many lessons there are
// depends on the document. The plan is kept on this device.

export interface PlannedLesson {
  title: string
  description: string
  /** The learning objectives of the official document this lesson covers. */
  content?: string
}

/** Most lessons a plan can have (lesson ids keep the number in two digits). */
export const MAX_LESSONS = 40
// Professional courses: the optional modules the student chose per subject (from the profile).
// The plan then covers only the year's mandatory modules plus these.
let planModules: Record<string, string[]> | undefined = (() => {
  try { return JSON.parse(localStorage.getItem('mivvi_userProfile') || 'null')?.modules } catch { return undefined }
})()
export function setPlanModules(modules?: Record<string, string[]>) { planModules = modules }

/** The modules a plan follows, or null when the subject has no modules (not a professional course). */
const modulesFor = (subject: string, year: string, course?: string | null) =>
  chosenModules(subject, course, year, planModules?.[subject]) || null

const KEY = (subject: string, year: string, course?: string | null) => {
  const mods = modulesFor(subject, year, course)
  // Each set of modules is its own plan (module numbers only: letters, digits and dots).
  const sig = mods ? `_m${mods.map((m) => m.n.replace(/[^A-Za-z0-9]/g, '')).join('.')}` : ''
  return `mivvi_plan_v3_${subject}_${year}_${course || '-'}${sig}`.slice(0, 170)
}
const inFlight = new Map<string, Promise<PlannedLesson[] | null>>()

export function getCachedPlan(subject: string, year?: string | null, course?: string | null): PlannedLesson[] | null {
  if (!year) return null
  try {
    const raw = localStorage.getItem(KEY(subject, year, course))
    const plan = raw ? JSON.parse(raw) : null
    return Array.isArray(plan) && plan.length ? plan : null
  } catch {
    return null
  }
}

export function fetchPlan(subject: string, year: string, course?: string | null): Promise<PlannedLesson[] | null> {
  const key = KEY(subject, year, course)
  const cached = getCachedPlan(subject, year, course)
  if (cached) return Promise.resolve(cached)
  if (inFlight.has(key)) return inFlight.get(key)!

  const n = yearNumber(year)
  // Planning sends the official document to the AI: when the AI is busy (429), wait and try again.
  const ask = async (context: Record<string, unknown>) => {
    for (const wait of [0, 8000, 20000]) {
      if (wait) await new Promise((r) => setTimeout(r, wait))
      try { return await askKodu({ mode: 'plan', context }) } catch (e) { if ((e as KoduError).status !== 429 || wait === 20000) throw e }
    }
    throw new Error('busy')
  }
  // Shared plans: the first student to open a subject/year plans it; everyone else reads it from Firestore.
  const sharedId = key.replace(/^mivvi_plan_/, '')
  const fromShared = async (): Promise<PlannedLesson[] | null> => {
    try {
      const snap = await getDoc(doc(db, 'plans', sharedId))
      const lessons = snap.exists() ? (snap.data().lessons as PlannedLesson[]) : null
      return Array.isArray(lessons) && lessons.length >= 4 ? lessons.slice(0, MAX_LESSONS) : null
    } catch { return null }
  }
  const job = fromShared().then((shared) => shared ? (localStorage.setItem(key, JSON.stringify(shared)), shared) : ask({
      subject: subjectName(subject),
      subjectId: subject,
      schoolYear: `${n}.º ano (${n <= 9 ? 'Ensino Básico' : 'Ensino Secundário'}, Portugal)`,
      course: courseInfo(course)?.name,
      courseId: course || undefined,
      modules: modulesFor(subject, year, course)?.map((m) => ({ n: m.n, title: m.title })) || undefined,
      year: n,
      language: 'pt-PT',
  })
    .then((reply) => {
      const parsed = JSON.parse(reply.replace(/```json|```/g, '').trim())
      const lessons: PlannedLesson[] = (parsed.lessons || [])
        .filter((l: any) => l && typeof l.title === 'string' && l.title.trim())
        .slice(0, MAX_LESSONS)
        .map((l: any) => ({ title: String(l.title).trim().slice(0, 60), description: String(l.description || '').trim().slice(0, 140), content: String(l.content || '').trim().slice(0, 400) || undefined }))
      if (lessons.length < 4) return null
      localStorage.setItem(key, JSON.stringify(lessons))
      if (auth.currentUser) {
        setDoc(doc(db, 'plans', sharedId), JSON.parse(JSON.stringify({ lessons, subject, year, course: course || null, createdAt: Date.now(), by: auth.currentUser.uid })))
          .catch(() => { /* someone saved it first */ })
      }
      return lessons
    }))
    .catch((error) => {
      console.warn('Could not plan the lessons for', subject, error)
      return null
    })
    .finally(() => inFlight.delete(key))

  inFlight.set(key, job)
  return job
}

/** The plan of a subject: cached right away, otherwise fetched in the background. */
export function useLessonPlan(subject: string | null | undefined, year?: string | null, course?: string | null) {
  const [plan, setPlan] = useState<PlannedLesson[] | null>(() => (subject ? getCachedPlan(subject, year, course) : null))
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!subject || !year) { setPlan(null); return }
    const cached = getCachedPlan(subject, year, course)
    setPlan(cached)
    if (cached) return
    let alive = true
    setLoading(true)
    fetchPlan(subject, year, course).then((p) => { if (alive) { setPlan(p); setLoading(false) } })
    return () => { alive = false }
  }, [subject, year, course])

  return { plan, loading }
}
