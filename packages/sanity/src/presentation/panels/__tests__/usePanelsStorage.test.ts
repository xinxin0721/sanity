import {renderHook} from '@testing-library/react'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'

import {type PanelElement} from '../types'
import {usePanelsStorage} from '../usePanelsStorage'

const STORAGE_KEY = 'presentation/panels'

// 创建测试用的 panels
const createTestPanels = (count: number): PanelElement[] => {
  return Array.from({length: count}, (_, i) => ({
    id: `panel-${i}`,
    type: 'panel' as const,
    defaultSize: null,
    order: i,
    maxWidth: null,
    minWidth: 100,
  }))
}

describe('usePanelsStorage', () => {
  beforeEach(() => {
    // 清空 localStorage
    localStorage.removeItem(STORAGE_KEY)
  })

  afterEach(() => {
    localStorage.removeItem(STORAGE_KEY)
  })

  describe('get', () => {
    it('returns undefined when localStorage is empty', () => {
      const {result} = renderHook(() => usePanelsStorage())
      const panels = createTestPanels(2)

      const widths = result.current.get(panels)

      expect(widths).toBeUndefined()
    })

    it('returns undefined when localStorage contains invalid JSON', () => {
      localStorage.setItem(STORAGE_KEY, '{bad json')
      const {result} = renderHook(() => usePanelsStorage())
      const panels = createTestPanels(2)

      const widths = result.current.get(panels)

      expect(widths).toBeUndefined()
    })

    it('returns undefined when stored value is not an object', () => {
      localStorage.setItem(STORAGE_KEY, '"just a string"')
      const {result} = renderHook(() => usePanelsStorage())
      const panels = createTestPanels(2)

      const widths = result.current.get(panels)

      expect(widths).toBeUndefined()
    })

    it('returns undefined when stored value is null', () => {
      localStorage.setItem(STORAGE_KEY, 'null')
      const {result} = renderHook(() => usePanelsStorage())
      const panels = createTestPanels(2)

      const widths = result.current.get(panels)

      expect(widths).toBeUndefined()
    })

    it('returns undefined when stored value is an array', () => {
      localStorage.setItem(STORAGE_KEY, '[1, 2, 3]')
      const {result} = renderHook(() => usePanelsStorage())
      const panels = createTestPanels(2)

      const widths = result.current.get(panels)

      expect(widths).toBeUndefined()
    })

    it('returns undefined when widths is not an array', () => {
      const panels = createTestPanels(2)
      const key = panels.map((p) => `${p.id}:${p.order}`).join(',')
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[key]: 'not an array'}))

      const {result} = renderHook(() => usePanelsStorage())

      const widths = result.current.get(panels)

      expect(widths).toBeUndefined()
    })

    it('returns undefined when widths array length does not match panels length', () => {
      const panels = createTestPanels(3)
      const key = panels.map((p) => `${p.id}:${p.order}`).join(',')
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[key]: [50, 50]}))

      const {result} = renderHook(() => usePanelsStorage())

      const widths = result.current.get(panels)

      expect(widths).toBeUndefined()
    })

    it('returns undefined when widths contains non-number values', () => {
      const panels = createTestPanels(2)
      const key = panels.map((p) => `${p.id}:${p.order}`).join(',')
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[key]: [50, 'string']}))

      const {result} = renderHook(() => usePanelsStorage())

      const widths = result.current.get(panels)

      expect(widths).toBeUndefined()
    })

    it('returns undefined when widths contains null values', () => {
      const panels = createTestPanels(2)
      const key = panels.map((p) => `${p.id}:${p.order}`).join(',')
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[key]: [50, null]}))

      const {result} = renderHook(() => usePanelsStorage())

      const widths = result.current.get(panels)

      expect(widths).toBeUndefined()
    })

    it('returns widths when stored data is valid', () => {
      const panels = createTestPanels(2)
      const key = panels.map((p) => `${p.id}:${p.order}`).join(',')
      const storedWidths = [60, 40]
      localStorage.setItem(STORAGE_KEY, JSON.stringify({[key]: storedWidths}))

      const {result} = renderHook(() => usePanelsStorage())

      const widths = result.current.get(panels)

      expect(widths).toEqual(storedWidths)
    })

    it('returns widths for correct panel key when multiple panels are stored', () => {
      const panels1 = createTestPanels(2)
      const panels2 = createTestPanels(3)
      const key1 = panels1.map((p) => `${p.id}:${p.order}`).join(',')
      const key2 = panels2.map((p) => `${p.id}:${p.order}`).join(',')
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          [key1]: [50, 50],
          [key2]: [30, 40, 30],
        }),
      )

      const {result} = renderHook(() => usePanelsStorage())

      expect(result.current.get(panels1)).toEqual([50, 50])
      expect(result.current.get(panels2)).toEqual([30, 40, 30])
    })
  })

  describe('set', () => {
    it('stores widths for panels', () => {
      const {result} = renderHook(() => usePanelsStorage())
      const panels = createTestPanels(2)
      const widths = [70, 30]

      result.current.set(panels, widths)

      const key = panels.map((p) => `${p.id}:${p.order}`).join(',')
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      expect(stored[key]).toEqual(widths)
    })

    it('preserves other stored panels when setting new widths', () => {
      const panels1 = createTestPanels(2)
      const panels2 = createTestPanels(3)
      const key1 = panels1.map((p) => `${p.id}:${p.order}`).join(',')
      const key2 = panels2.map((p) => `${p.id}:${p.order}`).join(',')

      localStorage.setItem(STORAGE_KEY, JSON.stringify({[key1]: [50, 50]}))

      const {result} = renderHook(() => usePanelsStorage())

      result.current.set(panels2, [30, 40, 30])

      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      expect(stored[key1]).toEqual([50, 50])
      expect(stored[key2]).toEqual([30, 40, 30])
    })

    it('overwrites existing widths for same panels', () => {
      const {result} = renderHook(() => usePanelsStorage())
      const panels = createTestPanels(2)
      const key = panels.map((p) => `${p.id}:${p.order}`).join(',')

      result.current.set(panels, [50, 50])
      result.current.set(panels, [60, 40])

      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      expect(stored[key]).toEqual([60, 40])
    })

    it('handles invalid JSON in localStorage when setting new values', () => {
      localStorage.setItem(STORAGE_KEY, '{bad json')

      const {result} = renderHook(() => usePanelsStorage())
      const panels = createTestPanels(2)

      // 应该能够正常设置，不会因为读取失败而抛错
      expect(() => {
        result.current.set(panels, [50, 50])
      }).not.toThrow()

      const key = panels.map((p) => `${p.id}:${p.order}`).join(',')
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      expect(stored[key]).toEqual([50, 50])
    })
  })

  describe('setDebounced', () => {
    it('is a debounced version of set', () => {
      const {result} = renderHook(() => usePanelsStorage())
      const panels = createTestPanels(2)

      expect(typeof result.current.setDebounced).toBe('function')
      expect(result.current.setDebounced).not.toBe(result.current.set)
    })
  })
})
