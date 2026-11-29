import { describe, expect, it, vi } from 'vitest'

// The answer checks don't need Firebase or the AI: stub them.
vi.mock('../src/firebase', () => ({ auth: {}, db: {}, app: {} }))
vi.mock('../src/services/codevantumAI', () => ({ askKodu: vi.fn(), KoduError: class extends Error {} }))
const { normalizeAnswer, isCloseEnough } = await import('../src/services/aiService')

const ex = (correctAnswer: string, acceptedAnswers: string[] = []) => ({ id: '1', question: 'q', correctAnswer, acceptedAnswers, options: [], type: 'typing' } as any)

describe('normalizeAnswer', () => {
  it('ignores accents, case and extra spaces', () => {
    expect(normalizeAnswer('  Fotossíntese ')).toBe(normalizeAnswer('fotossintese'))
  })
  it('keeps the minus sign: -7 is not 7', () => {
    expect(normalizeAnswer('-7')).not.toBe(normalizeAnswer('7'))
    expect(normalizeAnswer('−7')).toBe(normalizeAnswer('-7')) // Unicode minus counts as minus
  })
})

describe('isCloseEnough (similar answers count)', () => {
  it('accepts small typos', () => {
    expect(isCloseEnough('fotosintese', ex('fotossíntese'))).toBe(true)
  })
  it('accepts an accepted alternative', () => {
    expect(isCloseEnough('D. Afonso Henriques', ex('Afonso Henriques', ['D. Afonso Henriques']))).toBe(true)
  })
  it('accepts the same number written differently', () => {
    expect(isCloseEnough('0,5', ex('0.5'))).toBe(true)
  })
  it('rejects a different answer', () => {
    expect(isCloseEnough('respiração', ex('fotossíntese'))).toBe(false)
  })
  it('rejects the wrong sign', () => {
    expect(isCloseEnough('7', ex('-7'))).toBe(false)
  })
})
