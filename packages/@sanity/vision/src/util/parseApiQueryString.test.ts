import {type TFunction} from 'sanity'
import {describe, expect, it} from 'vitest'

import {buildRawParams, parseApiQueryString} from './parseApiQueryString'
import {tryParseParams} from './tryParseParams'

describe('parseApiQueryString', () => {
  it('parses valid JSON $-params', () => {
    const qs = new URLSearchParams('query=*[_type==$type]&$type="post"')
    const result = parseApiQueryString(qs)

    expect(result.query).toBe('*[_type==$type]')
    expect(result.params).toEqual({type: 'post'})
    expect(result.rawParamEntries).toEqual({type: '"post"'})
  })

  it('does not throw on invalid JSON $-params', () => {
    const qs = new URLSearchParams('query=*[_type==$type]&$type={bad')

    expect(() => parseApiQueryString(qs)).not.toThrow()

    const result = parseApiQueryString(qs)
    expect(result.query).toBe('*[_type==$type]')
    expect(result.params).toEqual({type: '{bad'})
    expect(result.rawParamEntries).toEqual({type: '{bad'})
  })

  it('handles a mix of valid and invalid $-params', () => {
    const qs = new URLSearchParams('query=*&$slug="hello"&$broken={nope&$count=42')
    const result = parseApiQueryString(qs)

    expect(result.params.slug).toBe('hello')
    expect(result.params.broken).toBe('{nope')
    expect(result.params.count).toBe(42)

    expect(result.rawParamEntries).toEqual({
      slug: '"hello"',
      broken: '{nope',
      count: '42',
    })
  })

  it('extracts perspective into options', () => {
    const qs = new URLSearchParams('query=*&perspective=published')
    const result = parseApiQueryString(qs)

    expect(result.options).toEqual({perspective: 'published'})
    expect(result.params).toEqual({})
  })

  it('ignores non-$ non-perspective keys', () => {
    const qs = new URLSearchParams('query=*&foo=bar&perspective=raw')
    const result = parseApiQueryString(qs)

    expect(result.params).toEqual({})
    expect(result.options).toEqual({perspective: 'raw'})
  })

  it('returns empty params when no $-params exist', () => {
    const qs = new URLSearchParams('query=*')
    const result = parseApiQueryString(qs)

    expect(result.params).toEqual({})
    expect(result.rawParamEntries).toEqual({})
  })
})

describe('buildRawParams', () => {
  it('returns default placeholder for empty entries', () => {
    expect(buildRawParams({})).toBe('{\n  \n}')
  })

  it('builds valid JSON object for valid entries', () => {
    const raw = buildRawParams({slug: '"post"', count: '42'})
    expect(raw).toBe('{\n  "slug": "post",\n  "count": 42\n}')
    // The result must be parseable as JSON
    expect(() => JSON.parse(raw)).not.toThrow()
  })

  it('embeds invalid JSON values verbatim', () => {
    const raw = buildRawParams({type: '{bad'})
    expect(raw).toBe('{\n  "type": {bad\n}')
    // The result must NOT be parseable as JSON
    expect(() => JSON.parse(raw)).toThrow()
  })
})

describe('paste URL end-to-end: parse → buildRawParams → tryParseParams', () => {
  // Minimal mock for the translation function
  const t = ((key: string) => key) as unknown as TFunction<'vision'>

  it('valid $-params round-trip into a usable params object', () => {
    const qs = new URLSearchParams('query=*[_type==$type]&$type="post"')
    const parsed = parseApiQueryString(qs)
    const raw = buildRawParams(parsed.rawParamEntries)
    const result = tryParseParams(raw, t)

    expect(result).not.toBeInstanceOf(Error)
    expect(result).toEqual({type: 'post'})
  })

  it('invalid $-params surface an Error instead of crashing', () => {
    const qs = new URLSearchParams('query=*[_type==$type]&$type={bad')
    const parsed = parseApiQueryString(qs)
    const raw = buildRawParams(parsed.rawParamEntries)
    const result = tryParseParams(raw, t)

    expect(result).toBeInstanceOf(Error)
  })

  it('perspective option is unaffected by invalid $-params', () => {
    const qs = new URLSearchParams('query=*&$type={bad&perspective=published')
    const parsed = parseApiQueryString(qs)

    expect(parsed.options).toEqual({perspective: 'published'})

    // Params are broken, but the perspective is still accessible
    const raw = buildRawParams(parsed.rawParamEntries)
    const result = tryParseParams(raw, t)
    expect(result).toBeInstanceOf(Error)
  })
})
