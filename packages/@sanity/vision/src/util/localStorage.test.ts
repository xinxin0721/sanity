import {afterEach, describe, expect, it} from 'vitest'

import {clearLocalStorage, getLocalStorage} from './localStorage'

afterEach(() => {
  localStorage.clear()
})

describe('clearLocalStorage', () => {
  it('removes all sanityVision:-prefixed keys', () => {
    localStorage.setItem('sanityVision:a', '1')
    localStorage.setItem('sanityVision:b', '2')
    localStorage.setItem('sanityVision:c', '3')

    clearLocalStorage()

    expect(localStorage.getItem('sanityVision:a')).toBeNull()
    expect(localStorage.getItem('sanityVision:b')).toBeNull()
    expect(localStorage.getItem('sanityVision:c')).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('removes consecutive prefixed keys without skipping any', () => {
    // This is the exact scenario that triggered the bug:
    // forward iteration + removeItem shifts indices, causing skips.
    localStorage.setItem('sanityVision:a', '1')
    localStorage.setItem('sanityVision:b', '2')

    clearLocalStorage()

    expect(localStorage.getItem('sanityVision:a')).toBeNull()
    expect(localStorage.getItem('sanityVision:b')).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('does not remove keys without the prefix', () => {
    localStorage.setItem('other:key', 'keep')
    localStorage.setItem('sanityVision:a', 'remove')
    localStorage.setItem('anotherKey', 'keep')

    clearLocalStorage()

    expect(localStorage.getItem('other:key')).toBe('keep')
    expect(localStorage.getItem('anotherKey')).toBe('keep')
    expect(localStorage.getItem('sanityVision:a')).toBeNull()
    expect(localStorage.length).toBe(2)
  })

  it('handles interleaved prefixed and non-prefixed keys', () => {
    localStorage.setItem('keep1', 'a')
    localStorage.setItem('sanityVision:x', '1')
    localStorage.setItem('keep2', 'b')
    localStorage.setItem('sanityVision:y', '2')
    localStorage.setItem('keep3', 'c')
    localStorage.setItem('sanityVision:z', '3')

    clearLocalStorage()

    expect(localStorage.getItem('sanityVision:x')).toBeNull()
    expect(localStorage.getItem('sanityVision:y')).toBeNull()
    expect(localStorage.getItem('sanityVision:z')).toBeNull()
    expect(localStorage.getItem('keep1')).toBe('a')
    expect(localStorage.getItem('keep2')).toBe('b')
    expect(localStorage.getItem('keep3')).toBe('c')
    expect(localStorage.length).toBe(3)
  })

  it('is a no-op when localStorage is empty', () => {
    expect(localStorage.length).toBe(0)
    clearLocalStorage()
    expect(localStorage.length).toBe(0)
  })

  it('is a no-op when no prefixed keys exist', () => {
    localStorage.setItem('foo', 'bar')
    localStorage.setItem('baz', 'qux')

    clearLocalStorage()

    expect(localStorage.length).toBe(2)
  })
})

describe('getLocalStorage', () => {
  it('returns default value for missing key', () => {
    const store = getLocalStorage('test')
    expect(store.get('missing', 'default')).toBe('default')
  })

  it('persists and retrieves a value via set/get', () => {
    const store = getLocalStorage('test')
    store.set('key', 42)
    expect(store.get('key', 0)).toBe(42)

    expect(JSON.parse(localStorage.getItem('sanityVision:test')!)).toEqual({key: 42})
  })

  it('merges properties into existing state in localStorage', () => {
    const store = getLocalStorage('test')
    store.set('a', 1)
    store.merge({b: 2, c: 3})

    const persisted = JSON.parse(localStorage.getItem('sanityVision:test')!)
    expect(persisted).toEqual({a: 1, b: 2, c: 3})
  })

  it('overwrites existing keys on merge in localStorage', () => {
    const store = getLocalStorage('test')
    store.set('a', 1)
    store.merge({a: 99})

    const persisted = JSON.parse(localStorage.getItem('sanityVision:test')!)
    expect(persisted).toEqual({a: 99})
  })

  it('loads persisted state from localStorage on first access', () => {
    localStorage.setItem('sanityVision:persisted', JSON.stringify({x: 'hello'}))

    const store = getLocalStorage('persisted')
    expect(store.get('x', '')).toBe('hello')
  })

  it('falls back to empty state on invalid JSON', () => {
    localStorage.setItem('sanityVision:bad', 'not-json')

    const store = getLocalStorage('bad')
    expect(store.get('key', 'fallback')).toBe('fallback')
  })

  it('falls back to empty state when stored value is not a plain object', () => {
    localStorage.setItem('sanityVision:arr', JSON.stringify([1, 2, 3]))

    const store = getLocalStorage('arr')
    expect(store.get('key', 'fallback')).toBe('fallback')
  })
})
