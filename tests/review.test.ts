// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/firebase', () => ({ auth: {}, db: {}, app: {} }))
// A small in-memory localStorage (recent Node versions hide jsdom's one).
const store = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)) },
  removeItem: (k: string) => { store.delete(k) }, clear: () => store.clear(),
} })
const r = await import('../src/services/review')

const DAY = 86400000
const ex = { id: 'q', question: 'Capital de Portugal?', correctAnswer: 'Lisboa', options: [], type: 'typing' } as any
const item = () => JSON.parse(localStorage.getItem('mivvi_review_v1') || '[]')[0]
const daysUntil = (t: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); return Math.round((t - d.getTime()) / DAY) }

describe('Rever (spaced repetition)', () => {
  beforeEach(() => localStorage.clear())

  it('a wrong answer comes back tomorrow', () => {
    r.addMistake('geografia', ex)
    expect(daysUntil(item().due)).toBe(1)
    expect(r.countAll('geografia')).toBe(1)
  })

  it('each right answer waits longer: 2, 4, 8, 16 days, then it is learnt', () => {
    r.addMistake('geografia', ex)
    for (const days of [2, 4, 8, 16]) {
      r.recordReview('geografia', ex, true)
      expect(daysUntil(item().due)).toBe(days)
    }
    r.recordReview('geografia', ex, true)
    expect(r.countAll('geografia')).toBe(0)
  })

  it('a wrong answer during review starts over', () => {
    r.addMistake('geografia', ex)
    r.recordReview('geografia', ex, true)
    r.recordReview('geografia', ex, false)
    expect(item().step).toBe(0)
    expect(daysUntil(item().due)).toBe(1)
  })

  it('only questions that are due show up today', () => {
    r.addMistake('geografia', ex)
    expect(r.dueToday('geografia')).toHaveLength(0)
    const all = JSON.parse(localStorage.getItem('mivvi_review_v1')!)
    all[0].due = Date.now() - 1000
    localStorage.setItem('mivvi_review_v1', JSON.stringify(all))
    expect(r.dueToday('geografia')).toHaveLength(1)
  })
})
