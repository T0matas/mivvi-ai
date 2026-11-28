import { Exercise } from '../types'
import { questionId } from './sharedLessons'

// "Rever": spaced repetition of the questions a student got wrong. A wrong
// answer puts the question in the review box; it comes back the next day.
// Each time it's answered right it waits longer (1 → 2 → 4 → 8 → 16 days);
// right on the last step and it's learnt (leaves the box). Wrong again and it
// starts over. Kept on this device.

export const REVIEW_LESSON_ID = 99998
const KEY = 'mivvi_review_v1'
const DAY = 86400000
const INTERVALS = [1, 2, 4, 8, 16] // days before it comes back, per step
const MAX_ITEMS = 300
const PER_SESSION = 10

export interface ReviewItem { id: string; subject: string; exercise: Exercise; step: number; due: number; added: number }

const read = (): ReviewItem[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
const write = (items: ReviewItem[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(items.slice(-MAX_ITEMS))) } catch { /* storage full */ }
  window.dispatchEvent(new Event('mivvi-review'))
}
/** Midnight-based, so "tomorrow" means tomorrow whatever the hour. */
const daysFromNow = (days: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() + days * DAY }

/** A wrong answer in a lesson: the question goes (back) to the start of the review box. */
export function addMistake(subject: string, exercise: Exercise) {
  const id = `${subject}:${questionId(exercise)}`
  const items = read().filter((i) => i.id !== id)
  items.push({ id, subject, exercise, step: 0, due: daysFromNow(INTERVALS[0]), added: Date.now() })
  write(items)
}

/** The questions of this subject that are due today (oldest first, at most one session). */
export function dueToday(subject: string): ReviewItem[] {
  const now = Date.now()
  return read().filter((i) => i.subject === subject && i.due <= now).sort((a, b) => a.due - b.due).slice(0, PER_SESSION)
}

export const countDue = (subject: string) => { const now = Date.now(); return read().filter((i) => i.subject === subject && i.due <= now).length }
export const countAll = (subject: string) => read().filter((i) => i.subject === subject).length

/** An answer during a review: right → waits longer (or is learnt), wrong → back to tomorrow. */
export function recordReview(subject: string, exercise: Exercise, correct: boolean) {
  const id = `${subject}:${questionId(exercise)}`
  const items = read()
  const item = items.find((i) => i.id === id)
  if (!item) return
  if (!correct) { item.step = 0; item.due = daysFromNow(INTERVALS[0]) }
  else if (item.step >= INTERVALS.length - 1) { write(items.filter((i) => i.id !== id)); return }
  else { item.step += 1; item.due = daysFromNow(INTERVALS[item.step]) }
  write(items)
}

/** A question the student reported shouldn't keep coming back. */
export function dropFromReview(subject: string, exercise: Exercise) {
  const id = `${subject}:${questionId(exercise)}`
  write(read().filter((i) => i.id !== id))
}
