import {useMemo} from 'react'

import {debounce} from '../util/debounce'
import {type PanelElement} from './types'

const itemKey = 'presentation/panels'

type StoredPanelsState = Record<string, number[]>

const getStoredItem = (): StoredPanelsState => {
  try {
    const raw = localStorage.getItem(itemKey)
    if (raw === null) return {}
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {}
    }
    return parsed as StoredPanelsState
  } catch {
    return {}
  }
}

const isValidWidths = (value: unknown, expectedLength: number): value is number[] => {
  return (
    Array.isArray(value) &&
    value.length === expectedLength &&
    value.every((v) => typeof v === 'number' && Number.isFinite(v))
  )
}
const setStoredItem = (data: StoredPanelsState) => {
  localStorage.setItem(itemKey, JSON.stringify(data))
}

const getKeyForPanels = (panels: PanelElement[]) => {
  return panels.map((panel) => [panel.id, panel.order].join(':')).join(',')
}

export function usePanelsStorage(): {
  get: (panels: PanelElement[]) => number[] | undefined
  set: (panels: PanelElement[], widths: number[]) => void
  setDebounced: (panels: PanelElement[], widths: number[]) => void
} {
  return useMemo(() => {
    const get = (panels: PanelElement[]) => {
      const stored = getStoredItem()
      const key = getKeyForPanels(panels)
      const value = stored[key]
      if (!isValidWidths(value, panels.length)) {
        return undefined
      }
      return value
    }

    const set = (panels: PanelElement[], widths: number[]) => {
      const stored = getStoredItem()
      const key = getKeyForPanels(panels)
      const data = {
        ...stored,
        [key]: widths,
      }
      setStoredItem(data)
    }

    const setDebounced = debounce(set, 100)
    return {
      get,
      set,
      setDebounced,
    }
  }, [])
}
