import {useMemo} from 'react'

import {debounce} from '../util/debounce'
import {type PanelElement} from './types'

const itemKey = 'presentation/panels'

type StoredPanelsState = Record<string, number[]>

const getStoredItem = (): StoredPanelsState => {
  try {
    const item = localStorage.getItem(itemKey)
    if (!item) return {}

    const parsed = JSON.parse(item)

    // 验证是否为对象
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {}
    }

    return parsed as StoredPanelsState
  } catch (err) {
    // JSON.parse 失败或其他错误，返回空对象
    return {}
  }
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
      const widths = stored[key]

      // 验证 widths 是否为数组
      if (!Array.isArray(widths)) {
        return undefined
      }

      // 验证数组长度是否匹配 panels 数量
      if (widths.length !== panels.length) {
        return undefined
      }

      // 验证每个元素是否为数字（允许 null 表示自动调整）
      const hasInvalidValue = widths.some((val) => val !== null && typeof val !== 'number')
      if (hasInvalidValue) {
        return undefined
      }

      // 如果包含 null，返回 undefined 让调用者使用默认值
      if (widths.some((val) => val === null)) {
        return undefined
      }

      return widths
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
