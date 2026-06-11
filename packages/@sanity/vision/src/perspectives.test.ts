import {describe, expect, it} from 'vitest'

import {
  getActivePerspective,
  isSupportedPerspective,
  isVirtualPerspective,
  resolveUrlPerspective,
  SUPPORTED_PERSPECTIVES,
  VIRTUAL_PERSPECTIVES,
} from './perspectives'

describe('perspectives', () => {
  describe('isSupportedPerspective', () => {
    it.each(SUPPORTED_PERSPECTIVES)('returns true for "%s"', (p) => {
      expect(isSupportedPerspective(p)).toBe(true)
    })

    it('returns false for unknown values', () => {
      expect(isSupportedPerspective('unknown')).toBe(false)
      expect(isSupportedPerspective('')).toBe(false)
      expect(isSupportedPerspective('release-abc')).toBe(false)
    })
  })

  describe('isVirtualPerspective', () => {
    it.each(VIRTUAL_PERSPECTIVES)('returns true for "%s"', (p) => {
      expect(isVirtualPerspective(p)).toBe(true)
    })

    it('returns false for non-virtual supported perspectives', () => {
      expect(isVirtualPerspective('raw')).toBe(false)
      expect(isVirtualPerspective('published')).toBe(false)
      expect(isVirtualPerspective('drafts')).toBe(false)
    })

    it('returns false for unknown values', () => {
      expect(isVirtualPerspective('unknown')).toBe(false)
      expect(isVirtualPerspective('')).toBe(false)
      expect(isVirtualPerspective(undefined)).toBe(false)
      expect(isVirtualPerspective(null)).toBe(false)
      expect(isVirtualPerspective(42)).toBe(false)
    })
  })

  describe('resolveUrlPerspective', () => {
    describe('non-virtual supported perspectives', () => {
      it('returns "published" directly from URL', () => {
        const result = resolveUrlPerspective('published', 'drafts')
        expect(result).toEqual({perspective: 'published', showWarning: false})
      })

      it('returns "drafts" directly from URL', () => {
        const result = resolveUrlPerspective('drafts', 'published')
        expect(result).toEqual({perspective: 'drafts', showWarning: false})
      })

      it('returns "raw" directly from URL', () => {
        const result = resolveUrlPerspective('raw', 'published')
        expect(result).toEqual({perspective: 'raw', showWarning: false})
      })

      it('does not show a warning', () => {
        expect(resolveUrlPerspective('published', undefined).showWarning).toBe(false)
        expect(resolveUrlPerspective('drafts', undefined).showWarning).toBe(false)
        expect(resolveUrlPerspective('raw', undefined).showWarning).toBe(false)
      })
    })

    describe('virtual perspectives', () => {
      it('falls back to "raw" with warning for "pinnedRelease"', () => {
        const result = resolveUrlPerspective('pinnedRelease', 'published')
        expect(result).toEqual({perspective: 'raw', showWarning: true})
      })

      it('falls back to "raw" with warning for "scheduledDrafts"', () => {
        const result = resolveUrlPerspective('scheduledDrafts', 'drafts')
        expect(result).toEqual({perspective: 'raw', showWarning: true})
      })

      it('falls back to "raw" regardless of current perspective', () => {
        expect(resolveUrlPerspective('pinnedRelease', undefined).perspective).toBe('raw')
        expect(resolveUrlPerspective('pinnedRelease', 'drafts').perspective).toBe('raw')
        expect(resolveUrlPerspective('scheduledDrafts', 'published').perspective).toBe('raw')
      })
    })

    describe('unsupported / unknown values', () => {
      it('falls back to current perspective without warning', () => {
        const result = resolveUrlPerspective('some-garbage', 'published')
        expect(result).toEqual({perspective: 'published', showWarning: false})
      })

      it('falls back to current perspective (undefined) without warning', () => {
        const result = resolveUrlPerspective('some-garbage', undefined)
        expect(result).toEqual({perspective: undefined, showWarning: false})
      })

      it('does not warn for empty string', () => {
        const result = resolveUrlPerspective('', 'drafts')
        expect(result).toEqual({perspective: 'drafts', showWarning: false})
      })
    })

    describe('missing perspective (undefined)', () => {
      it('returns current perspective without warning', () => {
        const result = resolveUrlPerspective(undefined, 'published')
        expect(result).toEqual({perspective: 'published', showWarning: false})
      })

      it('returns undefined when no current perspective either', () => {
        const result = resolveUrlPerspective(undefined, undefined)
        expect(result).toEqual({perspective: undefined, showWarning: false})
      })
    })
  })

  describe('getActivePerspective', () => {
    it('returns perspectiveStack for "pinnedRelease"', () => {
      const stack = ['release-abc', 'drafts'] as const
      const result = getActivePerspective({
        visionPerspective: 'pinnedRelease',
        perspectiveStack: [...stack],
      })
      expect(result).toEqual(stack)
    })

    it('returns scheduledDraftsStack for "scheduledDrafts"', () => {
      const scheduled = ['release-1', 'release-2', 'drafts'] as const
      const result = getActivePerspective({
        visionPerspective: 'scheduledDrafts',
        perspectiveStack: ['published'],
        scheduledDraftsStack: [...scheduled],
      })
      expect(result).toEqual(scheduled)
    })

    it('passes through "raw"', () => {
      const result = getActivePerspective({
        visionPerspective: 'raw',
        perspectiveStack: ['published'],
      })
      expect(result).toBe('raw')
    })

    it('passes through "published"', () => {
      const result = getActivePerspective({
        visionPerspective: 'published',
        perspectiveStack: ['published'],
      })
      expect(result).toBe('published')
    })

    it('passes through "drafts"', () => {
      const result = getActivePerspective({
        visionPerspective: 'drafts',
        perspectiveStack: ['published'],
      })
      expect(result).toBe('drafts')
    })

    it('returns undefined when visionPerspective is undefined', () => {
      const result = getActivePerspective({
        visionPerspective: undefined,
        perspectiveStack: ['published'],
      })
      expect(result).toBeUndefined()
    })
  })
})
