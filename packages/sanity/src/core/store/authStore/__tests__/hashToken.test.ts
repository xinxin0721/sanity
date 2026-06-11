import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'

import {consumeHashToken} from '../hashToken'

describe('consumeHashToken', () => {
  let replaceStateSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    replaceStateSpy = vi.spyOn(history, 'replaceState').mockImplementation(() => {})
  })

  afterEach(() => {
    replaceStateSpy.mockRestore()
    window.location.hash = ''
  })

  it('extracts token when parameter name is exactly "token"', () => {
    window.location.hash = '#token=' + 'a'.repeat(32)

    expect(consumeHashToken()).toBe('a'.repeat(32))
    expect(replaceStateSpy).toHaveBeenCalled()
  })

  it('returns undefined when hash has no token parameter', () => {
    window.location.hash = '#other=value'

    expect(consumeHashToken()).toBeUndefined()
    expect(replaceStateSpy).not.toHaveBeenCalled()
  })

  it('rejects tokens shorter than 32 characters', () => {
    window.location.hash = '#token=short'

    expect(consumeHashToken()).toBeUndefined()
    expect(replaceStateSpy).not.toHaveBeenCalled()
  })

  describe('does not match similar parameter names', () => {
    it('does not match "notoken"', () => {
      window.location.hash = '#notoken=' + 'a'.repeat(32)

      expect(consumeHashToken()).toBeUndefined()
      expect(replaceStateSpy).not.toHaveBeenCalled()
    })

    it('does not match "mytoken"', () => {
      window.location.hash = '#mytoken=' + 'a'.repeat(32)

      expect(consumeHashToken()).toBeUndefined()
      expect(replaceStateSpy).not.toHaveBeenCalled()
    })

    it('does not match "notoken" as a later parameter', () => {
      window.location.hash = '#foo=bar&notoken=' + 'a'.repeat(32)

      expect(consumeHashToken()).toBeUndefined()
      expect(replaceStateSpy).not.toHaveBeenCalled()
    })

    it('extracts real token and ignores "notoken" in the same hash', () => {
      const fakeValue = 'f'.repeat(32)
      const realValue = 'r'.repeat(32)
      window.location.hash = `#notoken=${fakeValue}&token=${realValue}`

      expect(consumeHashToken()).toBe(realValue)
    })
  })

  describe('preserves other hash params after consuming token', () => {
    it('preserves params after token', () => {
      window.location.hash = '#token=' + 'a'.repeat(32) + '&other=value'
      consumeHashToken()

      const url = new URL(replaceStateSpy.mock.calls[0][2] as string)
      expect(url.hash).toBe('#other=value')
    })

    it('preserves params before token', () => {
      window.location.hash = '#before=1&token=' + 'a'.repeat(32)
      consumeHashToken()

      const url = new URL(replaceStateSpy.mock.calls[0][2] as string)
      expect(url.hash).toBe('#before=1')
    })

    it('preserves params on both sides of token', () => {
      window.location.hash = '#before=1&token=' + 'a'.repeat(32) + '&after=2'
      consumeHashToken()

      const url = new URL(replaceStateSpy.mock.calls[0][2] as string)
      expect(url.hash).toBe('#before=1&after=2')
    })

    it('clears hash entirely when token is the only parameter', () => {
      window.location.hash = '#token=' + 'a'.repeat(32)
      consumeHashToken()

      const url = new URL(replaceStateSpy.mock.calls[0][2] as string)
      expect(url.hash).toBe('')
    })
  })
})
