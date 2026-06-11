import {act, renderHook} from '@testing-library/react'
import {type MutableRefObject} from 'react'
import {type RouterContextValue, type RouterState} from 'sanity/router'
import {describe, expect, it, vi} from 'vitest'

import {type FrameState, type PresentationStateParams} from '../types'
import {useParams} from '../useParams'

function createHookArgs(overrides?: {
  routerState?: RouterState & PresentationStateParams
  routerSearchParams?: Record<string, string>
}) {
  const routerNavigate: RouterContextValue['navigate'] = vi.fn()
  const routerState: RouterState & PresentationStateParams = overrides?.routerState ?? {
    id: 'post-1',
    type: 'post',
    path: undefined,
    _searchParams: [],
  }
  const routerSearchParams: Record<string, string> = overrides?.routerSearchParams ?? {}
  const frameStateRef: MutableRefObject<FrameState> = {
    current: {title: undefined, url: undefined},
  }
  const initialPreviewUrl = new URL('/', 'http://localhost:3333')

  return {
    args: {routerNavigate, routerState, routerSearchParams, frameStateRef, initialPreviewUrl},
    routerNavigate,
  }
}

describe('useParams', () => {
  describe('navigate', () => {
    it('does not mutate the caller state object', () => {
      const {args, routerNavigate} = createHookArgs()
      const {result} = renderHook(() => useParams(args))

      const callerState = {id: 'drafts.post-1', type: 'post'}

      act(() => {
        result.current.navigate({state: callerState})
      })

      expect(callerState.id).toBe('drafts.post-1')
      expect(routerNavigate).toHaveBeenCalledTimes(1)
      expect((routerNavigate as ReturnType<typeof vi.fn>).mock.calls[0][0]).toMatchObject({
        id: 'post-1',
        type: 'post',
      })
    })

    it('strips the drafts prefix from state.id before passing to the router', () => {
      const {args, routerNavigate} = createHookArgs()
      const {result} = renderHook(() => useParams(args))

      act(() => {
        result.current.navigate({state: {id: 'drafts.doc-abc', type: 'article'}})
      })

      const navigatedState = (routerNavigate as ReturnType<typeof vi.fn>).mock.calls[0][0]
      expect(navigatedState.id).toBe('doc-abc')
    })

    it('passes a published id through unchanged', () => {
      const {args, routerNavigate} = createHookArgs()
      const {result} = renderHook(() => useParams(args))

      act(() => {
        result.current.navigate({state: {id: 'post-1', type: 'post'}})
      })

      const navigatedState = (routerNavigate as ReturnType<typeof vi.fn>).mock.calls[0][0]
      expect(navigatedState.id).toBe('post-1')
    })

    it('maintains path/view/inspect/comment params on same-document navigation', () => {
      const {args, routerNavigate} = createHookArgs({
        routerState: {
          id: 'post-1',
          type: 'post',
          path: undefined,
          _searchParams: [
            ['preview', '/blog/hello'],
            ['perspective', 'drafts'],
            ['viewport', 'desktop'],
            ['path', 'title'],
            ['view', 'structure'],
            ['inspect', 'review'],
            ['comment', 'comment-1'],
          ],
        },
      })
      const {result} = renderHook(() => useParams(args))

      act(() => {
        result.current.navigate({state: {id: 'post-1', type: 'post'}})
      })

      const navigatedState = (routerNavigate as ReturnType<typeof vi.fn>).mock.calls[0][0]
      const paramMap = Object.fromEntries(navigatedState._searchParams)

      expect(paramMap.preview).toBe('/blog/hello')
      expect(paramMap.perspective).toBe('drafts')
      expect(paramMap.viewport).toBe('desktop')
      expect(paramMap.path).toBe('title')
      expect(paramMap.view).toBe('structure')
      expect(paramMap.inspect).toBe('review')
      expect(paramMap.comment).toBe('comment-1')
    })

    it('drops structure params on cross-document navigation, keeps presentation params', () => {
      const {args, routerNavigate} = createHookArgs({
        routerState: {
          id: 'post-1',
          type: 'post',
          path: undefined,
          _searchParams: [
            ['preview', '/blog/hello'],
            ['perspective', 'drafts'],
            ['viewport', 'desktop'],
            ['path', 'title'],
            ['view', 'structure'],
            ['inspect', 'review'],
            ['comment', 'comment-1'],
          ],
        },
      })
      const {result} = renderHook(() => useParams(args))

      act(() => {
        result.current.navigate({state: {id: 'post-2', type: 'post'}})
      })

      const navigatedState = (routerNavigate as ReturnType<typeof vi.fn>).mock.calls[0][0]
      const paramMap = Object.fromEntries(navigatedState._searchParams)

      // Presentation params are kept
      expect(paramMap.preview).toBe('/blog/hello')
      expect(paramMap.perspective).toBe('drafts')
      expect(paramMap.viewport).toBe('desktop')

      // Structure params are dropped
      expect(paramMap.path).toBeUndefined()
      expect(paramMap.view).toBeUndefined()
      expect(paramMap.inspect).toBeUndefined()
      expect(paramMap.comment).toBeUndefined()
    })

    it('treats drafts.X as same document when router state has published id X', () => {
      const {args, routerNavigate} = createHookArgs({
        routerState: {
          id: 'post-1',
          type: 'post',
          path: undefined,
          _searchParams: [
            ['preview', '/blog'],
            ['path', 'title'],
            ['view', 'structure'],
          ],
        },
      })
      const {result} = renderHook(() => useParams(args))

      const callerState = {id: 'drafts.post-1', type: 'post'}
      act(() => {
        result.current.navigate({state: callerState})
      })

      // Caller object unchanged
      expect(callerState.id).toBe('drafts.post-1')

      const navigatedState = (routerNavigate as ReturnType<typeof vi.fn>).mock.calls[0][0]
      const paramMap = Object.fromEntries(navigatedState._searchParams)

      // Router receives published id
      expect(navigatedState.id).toBe('post-1')

      // Same-document params are preserved
      expect(paramMap.path).toBe('title')
      expect(paramMap.view).toBe('structure')
    })
  })
})
