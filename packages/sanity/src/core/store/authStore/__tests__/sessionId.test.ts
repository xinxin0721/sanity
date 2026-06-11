import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'

describe('sessionId', () => {
  let replaceStateSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.resetModules()
    replaceStateSpy = vi.spyOn(history, 'replaceState').mockImplementation(() => {})
  })

  afterEach(() => {
    replaceStateSpy.mockRestore()
    window.location.hash = ''
  })

  it('extracts session ID from URL hash on module load and removes it from history', async () => {
    window.location.hash = '#sid=12345678901234567890'

    const {getHashSessionId: getSessionId} = await import('../sessionId')

    expect(getSessionId()).toBe('12345678901234567890')
    expect(replaceStateSpy).toHaveBeenCalled()
  })

  it('returns the session ID only once (one-time consumption)', async () => {
    window.location.hash = '#sid=12345678901234567890'

    const {getHashSessionId: getSessionId} = await import('../sessionId')

    expect(getSessionId()).toBe('12345678901234567890')
    expect(getSessionId()).toBeUndefined()
  })

  it('returns null when hash has no valid session ID', async () => {
    window.location.hash = '#other=value'

    const {getHashSessionId: getSessionId} = await import('../sessionId')
    expect(getSessionId()).toBeUndefined()
  })

  it('rejects session IDs shorter than 20 characters', async () => {
    window.location.hash = '#sid=short'

    const {getHashSessionId: getSessionId} = await import('../sessionId')
    expect(getSessionId()).toBeUndefined()
  })

  it('preserves other hash params when consuming the session ID', async () => {
    window.location.hash = '#sid=12345678901234567890&other=value'

    const {getHashSessionId: getSessionId} = await import('../sessionId')
    expect(getSessionId()).toBe('12345678901234567890')
    expect(replaceStateSpy).toHaveBeenCalled()

    const url = new URL(replaceStateSpy.mock.calls[0][2] as string)
    expect(url.hash).toBe('#other=value')
  })

  describe('does not match similar parameter names', () => {
    it('does not match "xsid"', async () => {
      window.location.hash = '#xsid=12345678901234567890'

      const {getHashSessionId: getSessionId} = await import('../sessionId')
      expect(getSessionId()).toBeUndefined()
      expect(replaceStateSpy).not.toHaveBeenCalled()
    })

    it('does not match "mysid"', async () => {
      window.location.hash = '#mysid=12345678901234567890'

      const {getHashSessionId: getSessionId} = await import('../sessionId')
      expect(getSessionId()).toBeUndefined()
      expect(replaceStateSpy).not.toHaveBeenCalled()
    })

    it('does not match "xsid" as a later parameter', async () => {
      window.location.hash = '#foo=bar&xsid=12345678901234567890'

      const {getHashSessionId: getSessionId} = await import('../sessionId')
      expect(getSessionId()).toBeUndefined()
      expect(replaceStateSpy).not.toHaveBeenCalled()
    })

    it('extracts real sid and ignores "xsid" in the same hash', async () => {
      window.location.hash = '#xsid=fakevalue01234567890&sid=12345678901234567890'

      const {getHashSessionId: getSessionId} = await import('../sessionId')
      expect(getSessionId()).toBe('12345678901234567890')
    })
  })

  describe('preserves other hash params after consuming sid', () => {
    it('preserves params before sid', async () => {
      window.location.hash = '#before=1&sid=12345678901234567890'

      await import('../sessionId')

      const url = new URL(replaceStateSpy.mock.calls[0][2] as string)
      expect(url.hash).toBe('#before=1')
    })

    it('preserves params on both sides of sid', async () => {
      window.location.hash = '#before=1&sid=12345678901234567890&after=2'

      await import('../sessionId')

      const url = new URL(replaceStateSpy.mock.calls[0][2] as string)
      expect(url.hash).toBe('#before=1&after=2')
    })

    it('clears hash entirely when sid is the only parameter', async () => {
      window.location.hash = '#sid=12345678901234567890'

      await import('../sessionId')

      const url = new URL(replaceStateSpy.mock.calls[0][2] as string)
      expect(url.hash).toBe('')
    })
  })
})
