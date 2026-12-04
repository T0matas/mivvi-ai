import { describe, expect, it } from 'vitest'
// @ts-ignore — plain JS server module
import { verifyFirebaseToken } from '../server/firebaseAuth.mjs'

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
