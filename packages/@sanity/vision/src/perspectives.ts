import {type ClientPerspective} from '@sanity/client'
import {type PerspectiveContextValue, type PerspectiveStack} from 'sanity'

export const SUPPORTED_PERSPECTIVES = [
  'pinnedRelease',
  'scheduledDrafts',
  'raw',
  'published',
  'drafts',
] as const

export type SupportedPerspective = (typeof SUPPORTED_PERSPECTIVES)[number]

/**
 * Virtual perspectives are recognised by Vision, but do not concretely reflect the names of real
 * perspectives. Virtual perspectives are transformed into real perspectives before being used to
 * interact with data.
 *
 * For example, the `pinnedRelease` virtual perspective is transformed to the real perspective
 * currently pinned in Studio, and `scheduledDrafts` is transformed to a stack of all scheduled
 * draft release IDs.
 */
export const VIRTUAL_PERSPECTIVES = ['pinnedRelease', 'scheduledDrafts'] as const

export type VirtualPerspective = (typeof VIRTUAL_PERSPECTIVES)[number]

export function isSupportedPerspective(p: string): p is SupportedPerspective {
  return SUPPORTED_PERSPECTIVES.includes(p as SupportedPerspective)
}

export function isVirtualPerspective(
  maybeVirtualPerspective: unknown,
): maybeVirtualPerspective is VirtualPerspective {
  return (
    typeof maybeVirtualPerspective === 'string' &&
    VIRTUAL_PERSPECTIVES.includes(maybeVirtualPerspective as VirtualPerspective)
  )
}

export function hasPinnedPerspective({selectedPerspectiveName}: PerspectiveContextValue): boolean {
  return typeof selectedPerspectiveName !== 'undefined'
}

/**
 * Resolves a perspective value from a pasted URL into a concrete perspective
 * that Vision can use for querying.
 *
 * - `drafts`, `published`, `raw` (non-virtual, supported) → used directly.
 * - `pinnedRelease`, `scheduledDrafts` (virtual) → rejected; falls back to `raw`
 *   and signals that a warning should be shown, since these are dynamic aliases
 *   that depend on Studio state and cannot be meaningfully restored from a URL.
 * - Unknown / unsupported values → silently falls back to the caller's current perspective.
 * - `undefined` (no perspective in URL) → silently falls back to the caller's current perspective.
 */
export function resolveUrlPerspective(
  urlPerspective: string | undefined,
  currentPerspective: SupportedPerspective | undefined,
): {perspective: SupportedPerspective | undefined; showWarning: boolean} {
  if (urlPerspective === undefined) {
    return {perspective: currentPerspective, showWarning: false}
  }

  if (isSupportedPerspective(urlPerspective) && !isVirtualPerspective(urlPerspective)) {
    return {perspective: urlPerspective, showWarning: false}
  }

  if (isVirtualPerspective(urlPerspective)) {
    return {perspective: 'raw', showWarning: true}
  }

  // Not a recognised perspective at all — keep current without warning
  return {perspective: currentPerspective, showWarning: false}
}

export function getActivePerspective({
  visionPerspective,
  perspectiveStack,
  scheduledDraftsStack,
}: {
  visionPerspective: ClientPerspective | SupportedPerspective | undefined
  perspectiveStack: PerspectiveContextValue['perspectiveStack']
  scheduledDraftsStack?: PerspectiveStack
}): ClientPerspective | undefined {
  if (visionPerspective === 'pinnedRelease') {
    return perspectiveStack
  }
  if (visionPerspective === 'scheduledDrafts') {
    return scheduledDraftsStack
  }
  return visionPerspective
}
