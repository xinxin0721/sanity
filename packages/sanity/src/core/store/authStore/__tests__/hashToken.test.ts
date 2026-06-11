import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'

import {consumeHashToken} from '../hashToken'

describe('consumeHashToken', () => {
  beforeEach(() => {
    vi.spyOn(history, 'replaceState').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    window.location.hash = ''
  })

  // 32-char token for tests
  const validToken = 'a'.repeat(32)

  it('extracts token from hash when token is the only param', () => {
    window.location.hash = `#token=${validToken}`
    expect(consumeHashToken()).toBe(validToken)
  })

  it('extracts token when it appears after other params', () => {
    window.location.hash = `#foo=bar&token=${validToken}`
    expect(consumeHashToken()).toBe(validToken)
  })

  it('extracts token when it appears before other params', () => {
    window.location.hash = `#token=${validToken}&other=value`
    expect(consumeHashToken()).toBe(validToken)
  })

  it('calls replaceState to clean the URL', () => {
    window.location.hash = `#token=${validToken}&other=value`
    consumeHashToken()
    expect(history.replaceState).toHaveBeenCalled()
  })

  it('does NOT match when param name is "notoken" (prefix "no" before "token")', () => {
    window.location.hash = `#notoken=${validToken}`
    expect(consumeHashToken()).toBeUndefined()
  })

  it('does NOT match when param name is "mytoken"', () => {
    window.location.hash = `#mytoken=${validToken}`
    expect(consumeHashToken()).toBeUndefined()
  })

  it('does NOT match when param name is "xsidtoken"', () => {
    window.location.hash = `#xsidtoken=${validToken}`
    expect(consumeHashToken()).toBeUndefined()
  })

  it('matches real token even when "notoken" is also present', () => {
    window.location.hash = `#notoken=${validToken}&token=${validToken}`
    expect(consumeHashToken()).toBe(validToken)
  })

  it('does not match tokens shorter than 32 characters', () => {
    window.location.hash = '#token=short'
    expect(consumeHashToken()).toBeUndefined()
  })

  it('returns undefined when hash has no token at all', () => {
    window.location.hash = '#other=value'
    expect(consumeHashToken()).toBeUndefined()
  })

  it('returns undefined when hash is empty', () => {
    window.location.hash = ''
    expect(consumeHashToken()).toBeUndefined()
  })
})
