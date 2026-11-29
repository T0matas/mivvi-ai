import { describe, expect, it } from 'vitest'
// @ts-ignore — plain JS server modules
import { cleanSvg } from '../server/codevantumAi.mjs'
// @ts-ignore
import { verifyFirebaseToken } from '../server/firebaseAuth.mjs'

describe('cleanSvg (AI drawings are made safe)', () => {
  const bad = 'Aqui: <svg viewBox="0 0 10 10" onload="alert(1)"><script>alert(2)</script><a href="https://x.pt"><rect width="5" height="5"/></a><image href="https://x.pt/a.png"/><circle r="3" fill="url(https://x.pt/#g)" onclick="x()"/><foreignObject><div>html</div></foreignObject><linearGradient id="g"/><rect fill="url(#g)"/></svg> fim'
  const out = cleanSvg(bad)
  it('removes scripts, handlers, links, images and HTML', () => {
    expect(out).not.toMatch(/<script|onload|onclick|<image|<foreignObject|https:\/\/x\.pt/)
  })
  it('keeps the drawing and its own references', () => {
    expect(out).toMatch(/^<svg/)
    expect(out).toContain('<rect width="5" height="5"/>')
    expect(out).toContain('url(#g)')
  })
  it('makes labels readable on the dark card', () => {
    expect(out).toContain('text{fill:#a1a1aa')
  })
  it('refuses something that is not an SVG', () => {
    expect(cleanSvg('olá, não sou um desenho')).toBe('')
  })
})

describe('verifyFirebaseToken (the server only trusts real sign-ins)', () => {
  const noCerts = async () => ({ ok: true, headers: new Headers(), json: async () => ({ k1: 'not a real certificate' }) }) as any
  it('refuses garbage', async () => {
    expect(await verifyFirebaseToken('abc', { fetchImpl: noCerts })).toBeNull()
  })
  it('refuses a token for another project or expired', async () => {
    const b = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
    const now = Math.floor(Date.now() / 1000)
    const other = `${b({ alg: 'RS256', kid: 'k1' })}.${b({ aud: 'outro-projeto', iss: 'https://securetoken.google.com/outro-projeto', sub: 'x', iat: now, exp: now + 60 })}.c2ln`
    const expired = `${b({ alg: 'RS256', kid: 'k1' })}.${b({ aud: 'mivvi-app', iss: 'https://securetoken.google.com/mivvi-app', sub: 'x', iat: now - 7200, exp: now - 3600 })}.c2ln`
    expect(await verifyFirebaseToken(other, { fetchImpl: noCerts })).toBeNull()
    expect(await verifyFirebaseToken(expired, { fetchImpl: noCerts })).toBeNull()
  })
})
