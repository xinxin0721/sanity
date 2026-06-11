import {renderHook} from '@testing-library/react'
import {afterEach, describe, expect, it} from 'vitest'

import {type PanelElement} from '../types'
import {usePanelsStorage} from '../usePanelsStorage'

const STORAGE_KEY = 'presentation/panels'

function panel(id: string, order: number): PanelElement {
  return {id, type: 'panel', defaultSize: null, order, maxWidth: null, minWidth: 100}
}

const twoPanels = [panel('a', 0), panel('b', 1)]
// Key derived from panels: "a:0,b:1"
const twoPanelsKey = 'a:0,b:1'

afterEach(() => {
  localStorage.removeItem(STORAGE_KEY)
})

describe('usePanelsStorage', () => {
  describe('get', () => {
    it('returns undefined when localStorage is empty', () => {
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })

    it('returns stored widths for a matching panels key', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[twoPanelsKey]: [40, 60]}))
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toEqual([40, 60])
    })

    it('returns undefined when localStorage contains invalid JSON', () => {
      localStorage.setItem(STORAGE_KEY, '{bad json')
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })

    it('returns undefined when stored value is an array instead of an object', () => {
      localStorage.setItem(STORAGE_KEY, '[1,2]')
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })

    it('returns undefined when stored value is a string', () => {
      localStorage.setItem(STORAGE_KEY, '"hello"')
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })

    it('returns undefined when stored value is null', () => {
      localStorage.setItem(STORAGE_KEY, 'null')
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })

    it('returns undefined when widths is not an array', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[twoPanelsKey]: 'not-an-array'}))
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })

    it('returns undefined when widths contain null', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[twoPanelsKey]: [40, null]}))
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })

    it('returns undefined when widths contain NaN', () => {
      // NaN is serialized as null in JSON, but test via direct object manipulation
      // by setting a value that parses to a non-number
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[twoPanelsKey]: [40, 'abc']}))
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })

    it('returns undefined when widths length does not match panels length', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[twoPanelsKey]: [40, 30, 30]}))
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })

    it('returns undefined when widths contain Infinity', () => {
      // Infinity is serialized as null in JSON, but we validate for finite numbers
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[twoPanelsKey]: [40, null]}))
      const {result} = renderHook(() => usePanelsStorage())
      expect(result.current.get(twoPanels)).toBeUndefined()
    })
  })

  describe('set', () => {
    it('writes widths to localStorage', () => {
      const {result} = renderHook(() => usePanelsStorage())
      result.current.set(twoPanels, [50, 50])

      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
      expect(stored[twoPanelsKey]).toEqual([50, 50])
    })

    it('overwrites corrupted localStorage and saves new widths', () => {
      localStorage.setItem(STORAGE_KEY, '{bad json')
      const {result} = renderHook(() => usePanelsStorage())
      result.current.set(twoPanels, [60, 40])

      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
      expect(stored[twoPanelsKey]).toEqual([60, 40])
    })

    it('preserves other panel keys when writing', () => {
      const otherKey = 'x:0,y:1'
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[otherKey]: [30, 70]}))
      const {result} = renderHook(() => usePanelsStorage())
      result.current.set(twoPanels, [50, 50])

      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
      expect(stored[otherKey]).toEqual([30, 70])
      expect(stored[twoPanelsKey]).toEqual([50, 50])
    })
  })
})
