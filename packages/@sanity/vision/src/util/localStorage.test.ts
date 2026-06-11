import {afterEach, beforeEach, describe, expect, it} from 'vitest'

import {clearLocalStorage, getLocalStorage} from './localStorage'

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  localStorage.clear()
})

describe('clearLocalStorage', () => {
  it('should remove all sanityVision: prefixed keys', () => {
    localStorage.setItem('sanityVision:a', '{"x":1}')
    localStorage.setItem('sanityVision:b', '{"y":2}')
    localStorage.setItem('sanityVision:c', '{"z":3}')

    clearLocalStorage()

    expect(localStorage.getItem('sanityVision:a')).toBeNull()
    expect(localStorage.getItem('sanityVision:b')).toBeNull()
    expect(localStorage.getItem('sanityVision:c')).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('should not remove keys without the sanityVision: prefix', () => {
    localStorage.setItem('otherKey', 'value')
    localStorage.setItem('sanityVision:data', '{"a":1}')
    localStorage.setItem('unrelated', 'keep')

    clearLocalStorage()

    expect(localStorage.getItem('otherKey')).toBe('value')
    expect(localStorage.getItem('unrelated')).toBe('keep')
    expect(localStorage.getItem('sanityVision:data')).toBeNull()
    expect(localStorage.length).toBe(2)
  })

  it('should handle empty localStorage without error', () => {
    expect(localStorage.length).toBe(0)
    expect(() => clearLocalStorage()).not.toThrow()
    expect(localStorage.length).toBe(0)
  })

  it('should remove consecutive prefixed keys (index-shift regression)', () => {
    // This is the exact bug scenario: when forward-iterating by index and
    // removing items, adjacent matching keys get skipped because
    // removeItem shifts subsequent indices down.
    localStorage.setItem('sanityVision:a', '1')
    localStorage.setItem('sanityVision:b', '2')

    clearLocalStorage()

    expect(localStorage.getItem('sanityVision:a')).toBeNull()
    expect(localStorage.getItem('sanityVision:b')).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('should remove all prefixed keys interleaved with non-prefixed keys', () => {
    localStorage.setItem('sanityVision:1', 'a')
    localStorage.setItem('keep-me', 'x')
    localStorage.setItem('sanityVision:2', 'b')
    localStorage.setItem('also-keep', 'y')
    localStorage.setItem('sanityVision:3', 'c')

    clearLocalStorage()

    expect(localStorage.getItem('sanityVision:1')).toBeNull()
    expect(localStorage.getItem('sanityVision:2')).toBeNull()
    expect(localStorage.getItem('sanityVision:3')).toBeNull()
    expect(localStorage.getItem('keep-me')).toBe('x')
    expect(localStorage.getItem('also-keep')).toBe('y')
    expect(localStorage.length).toBe(2)
  })

  it('should handle storage with only non-prefixed keys', () => {
    localStorage.setItem('foo', '1')
    localStorage.setItem('bar', '2')

    clearLocalStorage()

    expect(localStorage.getItem('foo')).toBe('1')
    expect(localStorage.getItem('bar')).toBe('2')
    expect(localStorage.length).toBe(2)
  })
})

describe('getLocalStorage', () => {
  it('should return default value when key does not exist', () => {
    const storage = getLocalStorage('test')
    expect(storage.get('missing', 'fallback')).toBe('fallback')
  })

  it('should persist and retrieve values via set/get', () => {
    const storage = getLocalStorage('test')
    storage.set('name', 'Alice')
    expect(storage.get('name', 'default')).toBe('Alice')
  })

  it('should write to localStorage under the correct key', () => {
    const storage = getLocalStorage('editor')
    storage.set('theme', 'dark')

    const raw = localStorage.getItem('sanityVision:editor')
    expect(raw).not.toBeNull()
    expect(JSON.parse(raw!)).toEqual({theme: 'dark'})
  })

  it('should merge props into existing state and persist to localStorage', () => {
    const storage = getLocalStorage('test')
    storage.set('a', 1)
    storage.set('b', 2)

    const result = storage.merge({b: 20, c: 30})

    // merge returns the combined state
    expect(result).toEqual({a: 1, b: 20, c: 30})

    // and persists it to localStorage
    const persisted = JSON.parse(localStorage.getItem('sanityVision:test')!)
    expect(persisted).toEqual({a: 1, b: 20, c: 30})
  })

  it('should handle corrupt JSON in localStorage gracefully', () => {
    localStorage.setItem('sanityVision:broken', 'not-valid-json{{{')

    const storage = getLocalStorage('broken')
    // Should fall back to empty state and return the default
    expect(storage.get('anything', 'safe')).toBe('safe')
  })

  it('should isolate different namespaces', () => {
    const storageA = getLocalStorage('nsA')
    const storageB = getLocalStorage('nsB')

    storageA.set('key', 'from-A')
    storageB.set('key', 'from-B')

    expect(storageA.get('key', '')).toBe('from-A')
    expect(storageB.get('key', '')).toBe('from-B')
  })
})
