import {
  type SupportedPerspective,
  isSupportedPerspective,
  isVirtualPerspective,
} from '../perspectives'

export interface ResolvedPerspective {
  perspective: SupportedPerspective | undefined
  isUnsupported: boolean
}

/**
 * Resolves a perspective value parsed from a pasted URL.
 *
 * - Virtual perspectives (`pinnedRelease`, `scheduledDrafts`) cannot be restored from a URL
 *   because they depend on runtime Studio state. Returns `'raw'` with `isUnsupported: true`.
 * - Concrete perspectives (`raw`, `published`, `drafts`) are returned as-is.
 * - Unknown or missing values return `undefined`.
 */
export function resolvePastedPerspective(urlPerspective: string | undefined): ResolvedPerspective {
  if (!urlPerspective) {
    return {perspective: undefined, isUnsupported: false}
  }

  if (isVirtualPerspective(urlPerspective)) {
    return {perspective: 'raw', isUnsupported: true}
  }

  if (isSupportedPerspective(urlPerspective)) {
    return {perspective: urlPerspective, isUnsupported: false}
  }

  return {perspective: undefined, isUnsupported: false}
}
