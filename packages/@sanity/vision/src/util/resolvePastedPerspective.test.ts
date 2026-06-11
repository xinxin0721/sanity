import {describe, expect, it} from 'vitest'

import {resolvePastedPerspective} from './resolvePastedPerspective'

describe('resolvePastedPerspective', () => {
  it('returns concrete perspectives as-is', () => {
    expect(resolvePastedPerspective('raw')).toEqual({perspective: 'raw', isUnsupported: false})
    expect(resolvePastedPerspective('published')).toEqual({
      perspective: 'published',
      isUnsupported: false,
    })
    expect(resolvePastedPerspective('drafts')).toEqual({
      perspective: 'drafts',
      isUnsupported: false,
    })
  })

  it('falls back to "raw" for virtual perspective "pinnedRelease"', () => {
    expect(resolvePastedPerspective('pinnedRelease')).toEqual({
      perspective: 'raw',
      isUnsupported: true,
    })
  })

  it('falls back to "raw" for virtual perspective "scheduledDrafts"', () => {
    expect(resolvePastedPerspective('scheduledDrafts')).toEqual({
      perspective: 'raw',
      isUnsupported: true,
    })
  })

  it('returns undefined perspective for unknown values', () => {
    expect(resolvePastedPerspective('foobar')).toEqual({
      perspective: undefined,
      isUnsupported: false,
    })
  })

  it('returns undefined perspective when input is undefined', () => {
    expect(resolvePastedPerspective(undefined)).toEqual({
      perspective: undefined,
      isUnsupported: false,
    })
  })
})
