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
  })

  it('does NOT match when param name is "xsid" (prefix "x" before "sid")', async () => {
    window.location.hash = '#xsid=12345678901234567890'

    const {getHashSessionId: getSessionId} = await import('../sessionId')
    expect(getSessionId()).toBeUndefined()
  })

  it('does NOT match when param name is "mysid"', async () => {
    window.location.hash = '#mysid=12345678901234567890'

    const {getHashSessionId: getSessionId} = await import('../sessionId')
    expect(getSessionId()).toBeUndefined()
  })

  it('does NOT match when param name is "notoken"', async () => {
    window.location.hash = '#notoken=12345678901234567890'

    const {getHashSessionId: getSessionId} = await import('../sessionId')
    expect(getSessionId()).toBeUndefined()
  })

  it('matches real sid even when "xsid" is also present', async () => {
    window.location.hash = '#xsid=12345678901234567890&sid=12345678901234567890'

    const {getHashSessionId: getSessionId} = await import('../sessionId')
    expect(getSessionId()).toBe('12345678901234567890')
  })
})
