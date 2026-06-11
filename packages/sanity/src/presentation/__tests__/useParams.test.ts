import {act, renderHook} from '@testing-library/react'
import {beforeEach, describe, expect, it, vi} from 'vitest'

import type {FrameState, PresentationNavigateOptions, PresentationStateParams} from '../types'
import {useParams} from '../useParams'

const mockRouterNavigate = vi.fn()

/** Build a minimal set of arguments for `useParams`. */
function createHookArgs(overrides: {
  routerState?: PresentationStateParams & {_searchParams?: [string, string][]}
  routerSearchParams?: Record<string, string>
}) {
  const routerState = {
    _searchParams: [] as [string, string][],
    ...overrides.routerState,
  }
  return {
    initialPreviewUrl: new URL('http://localhost:3000'),
    routerNavigate: mockRouterNavigate,
    routerState,
    routerSearchParams: overrides.routerSearchParams ?? {},
    frameStateRef: {current: {title: undefined, url: undefined}} as {current: FrameState},
  }
}

/** Shorthand to call `navigate` from the rendered hook, wrapped in `act`. */
function callNavigate(
  navigate: (opts: PresentationNavigateOptions) => void,
  opts: PresentationNavigateOptions,
) {
  act(() => {
    navigate(opts)
  })
}

/** Extract the router state that was passed to `routerNavigate`. */
function lastRouterState() {
  return mockRouterNavigate.mock.calls.at(-1)?.[0]
}

/** Turn `_searchParams` tuples into a plain object for easy assertion. */
function searchParamsToObject(
  searchParams: [string, string | undefined][] | undefined,
): Record<string, string | undefined> {
  return Object.fromEntries(searchParams ?? [])
}

describe('useParams', () => {
  beforeEach(() => {
    mockRouterNavigate.mockReset()
  })

  // ---------------------------------------------------------------------------
  // navigate – caller object must not be mutated
  // ---------------------------------------------------------------------------
  describe('navigate', () => {
    it('does not mutate the caller\u2019s state object', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
          }),
        ),
      )

      const callerState = {id: 'drafts.post-1', type: 'post'}
      const original = {...callerState}

      callNavigate(result.current.navigate, {state: callerState})

      expect(callerState).toEqual(original)
      expect(callerState.id).toBe('drafts.post-1')
    })

    // -----------------------------------------------------------------------
    // Draft ID handling
    // -----------------------------------------------------------------------
    it('converts a draft id to a published id in the router state', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
          }),
        ),
      )

      callNavigate(result.current.navigate, {state: {id: 'drafts.post-1', type: 'post'}})

      expect(lastRouterState().id).toBe('post-1')
    })

    it('keeps a published id unchanged in the router state', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
          }),
        ),
      )

      callNavigate(result.current.navigate, {state: {id: 'post-1', type: 'post'}})

      expect(lastRouterState().id).toBe('post-1')
    })

    // -----------------------------------------------------------------------
    // Same-document navigation – maintain path / view / inspect / comment …
    // -----------------------------------------------------------------------
    describe('same-document navigation', () => {
      const currentSearchParams: Record<string, string> = {
        preview: 'http://localhost:3000/post-1',
        perspective: 'drafts',
        viewport: 'desktop',
        inspect: 'document',
        view: 'preview',
        path: 'body',
        comment: 'abc',
        since: 'rev123',
        rev: 'rev456',
      }

      it('preserves all maintained params when navigating within the same document', () => {
        const {result} = renderHook(() =>
          useParams(
            createHookArgs({
              routerState: {
                type: 'post',
                id: 'post-1',
                _searchParams: Object.entries(currentSearchParams),
              },
              routerSearchParams: currentSearchParams,
            }),
          ),
        )

        // Navigate to the same document (same id + type)
        callNavigate(result.current.navigate, {state: {id: 'post-1', type: 'post'}})

        const params = searchParamsToObject(lastRouterState()._searchParams)

        // Presentation-level params
        expect(params.preview).toBe('http://localhost:3000/post-1')
        expect(params.perspective).toBe('drafts')
        expect(params.viewport).toBe('desktop')

        // Structure/document-pane params
        expect(params.inspect).toBe('document')
        expect(params.view).toBe('preview')
        expect(params.path).toBe('body')
        expect(params.comment).toBe('abc')
        expect(params.since).toBe('rev123')
        expect(params.rev).toBe('rev456')
      })

      it('treats draft id and published id as the same document', () => {
        const {result} = renderHook(() =>
          useParams(
            createHookArgs({
              routerState: {
                type: 'post',
                id: 'post-1',
                _searchParams: Object.entries(currentSearchParams),
              },
              routerSearchParams: currentSearchParams,
            }),
          ),
        )

        // Navigate with a draft id – should still be considered "same document"
        callNavigate(result.current.navigate, {state: {id: 'drafts.post-1', type: 'post'}})

        const params = searchParamsToObject(lastRouterState()._searchParams)

        // Same-document params must still be preserved
        expect(params.inspect).toBe('document')
        expect(params.view).toBe('preview')
        expect(params.path).toBe('body')
        expect(params.comment).toBe('abc')
      })

      it('allows explicit params to override maintained ones', () => {
        const {result} = renderHook(() =>
          useParams(
            createHookArgs({
              routerState: {
                type: 'post',
                id: 'post-1',
                _searchParams: Object.entries(currentSearchParams),
              },
              routerSearchParams: currentSearchParams,
            }),
          ),
        )

        callNavigate(result.current.navigate, {
          state: {id: 'post-1', type: 'post'},
          params: {view: 'diff', inspect: undefined},
        })

        const params = searchParamsToObject(lastRouterState()._searchParams)

        expect(params.view).toBe('diff')
        // Explicit `undefined` from caller should override maintained value
        expect(params.inspect).toBeUndefined()
      })
    })

    // -----------------------------------------------------------------------
    // Cross-document navigation – only keep preview / perspective / viewport
    // -----------------------------------------------------------------------
    describe('cross-document navigation', () => {
      const currentSearchParams: Record<string, string> = {
        preview: 'http://localhost:3000/post-1',
        perspective: 'drafts',
        viewport: 'desktop',
        inspect: 'document',
        view: 'preview',
        path: 'body',
        comment: 'abc',
        since: 'rev123',
      }

      it('only maintains preview, perspective and viewport', () => {
        const {result} = renderHook(() =>
          useParams(
            createHookArgs({
              routerState: {
                type: 'post',
                id: 'post-1',
                _searchParams: Object.entries(currentSearchParams),
              },
              routerSearchParams: currentSearchParams,
            }),
          ),
        )

        // Navigate to a DIFFERENT document
        callNavigate(result.current.navigate, {state: {id: 'post-2', type: 'post'}})

        const params = searchParamsToObject(lastRouterState()._searchParams)

        // Presentation-level params should be kept
        expect(params.preview).toBe('http://localhost:3000/post-1')
        expect(params.perspective).toBe('drafts')
        expect(params.viewport).toBe('desktop')

        // Structure/document-pane params should be dropped
        expect(params.inspect).toBeUndefined()
        expect(params.view).toBeUndefined()
        expect(params.path).toBeUndefined()
        expect(params.comment).toBeUndefined()
        expect(params.since).toBeUndefined()
      })

      it('drops same-document params even when navigating with a draft id to a different document', () => {
        const {result} = renderHook(() =>
          useParams(
            createHookArgs({
              routerState: {
                type: 'post',
                id: 'post-1',
                _searchParams: Object.entries(currentSearchParams),
              },
              routerSearchParams: currentSearchParams,
            }),
          ),
        )

        // drafts.post-2 is a different document from post-1
        callNavigate(result.current.navigate, {state: {id: 'drafts.post-2', type: 'post'}})

        const routerState = lastRouterState()
        const params = searchParamsToObject(routerState._searchParams)

        // Published id in router
        expect(routerState.id).toBe('post-2')

        // Cross-document: structure params dropped
        expect(params.inspect).toBeUndefined()
        expect(params.view).toBeUndefined()
        expect(params.path).toBeUndefined()
        expect(params.comment).toBeUndefined()

        // Presentation params kept
        expect(params.preview).toBe('http://localhost:3000/post-1')
        expect(params.perspective).toBe('drafts')
        expect(params.viewport).toBe('desktop')
      })
    })

    // -----------------------------------------------------------------------
    // No state provided – keep current state
    // -----------------------------------------------------------------------
    it('maintains the current state when no state is provided', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {
              type: 'post',
              id: 'post-1',
              path: 'body',
              _searchParams: [
                ['preview', 'http://localhost:3000'],
                ['inspect', 'document'],
              ],
            },
            routerSearchParams: {
              preview: 'http://localhost:3000',
              inspect: 'document',
            },
          }),
        ),
      )

      callNavigate(result.current.navigate, {params: {view: 'preview'}})

      const routerState = lastRouterState()
      expect(routerState.id).toBe('post-1')
      expect(routerState.type).toBe('post')

      const params = searchParamsToObject(routerState._searchParams)
      expect(params.view).toBe('preview')
    })

    // -----------------------------------------------------------------------
    // replace flag
    // -----------------------------------------------------------------------
    it('passes replace flag through to routerNavigate', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
          }),
        ),
      )

      callNavigate(result.current.navigate, {
        state: {id: 'post-1', type: 'post'},
        replace: true,
      })

      expect(mockRouterNavigate).toHaveBeenCalledWith(expect.anything(), {replace: true})
    })

    it('defaults replace to false', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
          }),
        ),
      )

      callNavigate(result.current.navigate, {state: {id: 'post-1', type: 'post'}})

      expect(mockRouterNavigate).toHaveBeenCalledWith(expect.anything(), {replace: false})
    })
  })

  // ---------------------------------------------------------------------------
  // params – correct parsing of router state
  // ---------------------------------------------------------------------------
  describe('params', () => {
    it('strips the drafts. prefix from the id when reading router state', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'drafts.post-1'},
            routerSearchParams: {preview: 'http://localhost:3000'},
          }),
        ),
      )

      expect(result.current.params.id).toBe('post-1')
    })

    it('returns the id as-is when it has no drafts. prefix', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
            routerSearchParams: {},
          }),
        ),
      )

      expect(result.current.params.id).toBe('post-1')
    })

    it('merges search params into the params object', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
            routerSearchParams: {
              preview: 'http://localhost:3000',
              perspective: 'drafts',
              viewport: 'mobile',
              inspect: 'document',
              view: 'preview',
            },
          }),
        ),
      )

      expect(result.current.params.preview).toBe('http://localhost:3000')
      expect(result.current.params.perspective).toBe('drafts')
      expect(result.current.params.viewport).toBe('mobile')
      expect(result.current.params.inspect).toBe('document')
      expect(result.current.params.view).toBe('preview')
    })

    it('falls back to the initial preview URL when no preview param exists', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
            routerSearchParams: {},
          }),
        ),
      )

      expect(result.current.params.preview).toBe('http://localhost:3000/')
    })
  })

  // ---------------------------------------------------------------------------
  // isSameDocument
  // ---------------------------------------------------------------------------
  describe('isSameDocument', () => {
    it('returns true when id and type match the current router state', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
          }),
        ),
      )

      expect(result.current.isSameDocument({id: 'post-1', type: 'post'})).toBe(true)
    })

    it('returns false when id differs', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
          }),
        ),
      )

      expect(result.current.isSameDocument({id: 'post-2', type: 'post'})).toBe(false)
    })

    it('returns false when type differs', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
          }),
        ),
      )

      expect(result.current.isSameDocument({id: 'post-1', type: 'page'})).toBe(false)
    })
  })

  // ---------------------------------------------------------------------------
  // searchParams and structureParams
  // ---------------------------------------------------------------------------
  describe('searchParams', () => {
    it('returns only presentation-level search params', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
            routerSearchParams: {
              preview: 'http://localhost:3000',
              perspective: 'drafts',
              viewport: 'desktop',
              inspect: 'document', // structure param – should not appear
              view: 'preview', // structure param – should not appear
            },
          }),
        ),
      )

      expect(result.current.searchParams).toEqual({
        preview: 'http://localhost:3000',
        perspective: 'drafts',
        viewport: 'desktop',
      })
    })
  })

  describe('structureParams', () => {
    it('returns only document-pane-level params', () => {
      const {result} = renderHook(() =>
        useParams(
          createHookArgs({
            routerState: {type: 'post', id: 'post-1'},
            routerSearchParams: {
              preview: 'http://localhost:3000', // presentation param – should not appear
              inspect: 'document',
              view: 'preview',
              comment: 'abc',
            },
          }),
        ),
      )

      expect(result.current.structureParams).toEqual({
        inspect: 'document',
        view: 'preview',
        comment: 'abc',
      })
    })
  })
})
