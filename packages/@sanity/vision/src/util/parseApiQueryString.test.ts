import {describe, expect, it} from 'vitest'

import {parseApiQueryString} from './parseApiQueryString'

describe('parseApiQueryString', () => {
  it('extracts query from search params', () => {
    const qs = new URLSearchParams('query=*[_type == "post"]')
    expect(parseApiQueryString(qs).query).toBe('*[_type == "post"]')
  })

  it('returns empty string when query is missing', () => {
    const qs = new URLSearchParams('')
    expect(parseApiQueryString(qs).query).toBe('')
  })

  it('extracts $-prefixed params and JSON-parses their values', () => {
    const qs = new URLSearchParams('query=*&$limit=10&$name="hello"')
    const result = parseApiQueryString(qs)
    expect(result.params).toEqual({limit: 10, name: 'hello'})
  })

  it('extracts perspective into options', () => {
    const qs = new URLSearchParams('query=*&perspective=published')
    const result = parseApiQueryString(qs)
    expect(result.options).toEqual({perspective: 'published'})
  })

  it('does not put non-$ non-perspective keys into params or options', () => {
    const qs = new URLSearchParams('query=*&tag=myTag')
    const result = parseApiQueryString(qs)
    expect(result.params).toEqual({})
    expect(result.options).toEqual({})
  })
})
