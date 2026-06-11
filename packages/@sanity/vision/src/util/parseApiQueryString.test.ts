import {describe, expect, it} from 'vitest'

import {buildRawParams, parseApiQueryString, type ParamError} from './parseApiQueryString'

function qs(str: string): URLSearchParams {
  return new URLSearchParams(str)
}

describe('parseApiQueryString', () => {
  describe('query extraction', () => {
    it('extracts the query parameter', () => {
      const result = parseApiQueryString(qs('query=*[_type=="post"]'))
      expect(result.query).toBe('*[_type=="post"]')
    })

    it('returns empty string when query is missing', () => {
      const result = parseApiQueryString(qs('$slug="post"'))
      expect(result.query).toBe('')
    })
  })

  describe('valid $ params', () => {
    it('parses a string param (URL-encoded JSON)', () => {
      // $slug=%22post%22 → $slug="post" → parsed as the string "post"
      const result = parseApiQueryString(qs('$slug=%22post%22'))
      expect(result.params).toEqual({slug: 'post'})
      expect(result.paramErrors).toEqual({})
    })

    it('parses a number param', () => {
      const result = parseApiQueryString(qs('$limit=10'))
      expect(result.params).toEqual({limit: 10})
    })

    it('parses a boolean param', () => {
      const result = parseApiQueryString(qs('$draft=true'))
      expect(result.params).toEqual({draft: true})
    })

    it('parses a JSON object param', () => {
      // $filter={"_type":"post"} URL-encoded
      const result = parseApiQueryString(qs('$filter=%7B%22_type%22%3A%22post%22%7D'))
      expect(result.params).toEqual({filter: {_type: 'post'}})
    })

    it('parses a JSON array param', () => {
      // $ids=[1,2,3] URL-encoded
      const result = parseApiQueryString(qs('$ids=%5B1%2C2%2C3%5D'))
      expect(result.params).toEqual({ids: [1, 2, 3]})
    })

    it('parses null param', () => {
      const result = parseApiQueryString(qs('$val=null'))
      expect(result.params).toEqual({val: null})
    })

    it('parses multiple valid params', () => {
      const result = parseApiQueryString(qs('$slug=%22post%22&$limit=10&$draft=true'))
      expect(result.params).toEqual({slug: 'post', limit: 10, draft: true})
      expect(result.paramErrors).toEqual({})
    })
  })

  describe('invalid $ params (no throw)', () => {
    it('does not throw on invalid JSON', () => {
      // $type=%7Bbad → $type={bad
      expect(() => parseApiQueryString(qs('$type=%7Bbad'))).not.toThrow()
    })

    it('captures invalid param in paramErrors', () => {
      const result = parseApiQueryString(qs('$type=%7Bbad'))
      expect(result.params).toEqual({})
      expect(result.paramErrors).toHaveProperty('type')
      expect(result.paramErrors.type.value).toBe('{bad')
      expect(result.paramErrors.type.error).toBeTruthy()
    })

    it('captures multiple invalid params', () => {
      // $a={bad&$b=undefined
      const result = parseApiQueryString(qs('$a=%7Bbad&$b=undefined'))
      expect(result.params).toEqual({})
      expect(Object.keys(result.paramErrors)).toEqual(['a', 'b'])
    })

    it('separates valid params from invalid ones', () => {
      // $slug=%22post%22 (valid) & $type=%7Bbad (invalid)
      const result = parseApiQueryString(qs('$slug=%22post%22&$type=%7Bbad'))
      expect(result.params).toEqual({slug: 'post'})
      expect(result.paramErrors).toHaveProperty('type')
      expect(result.paramErrors.type.value).toBe('{bad')
    })

    it('handles empty value as invalid JSON', () => {
      const result = parseApiQueryString(qs('$empty='))
      expect(result.params).toEqual({})
      expect(result.paramErrors).toHaveProperty('empty')
    })
  })

  describe('perspective option', () => {
    it('captures perspective in options', () => {
      const result = parseApiQueryString(qs('perspective=published'))
      expect(result.options).toEqual({perspective: 'published'})
    })

    it('perspective is not affected by invalid $ params', () => {
      const result = parseApiQueryString(qs('perspective=published&$type=%7Bbad'))
      expect(result.options).toEqual({perspective: 'published'})
      expect(result.paramErrors).toHaveProperty('type')
    })

    it('perspective works alongside valid params', () => {
      const result = parseApiQueryString(qs('query=*&perspective=drafts&$slug=%22post%22'))
      expect(result.query).toBe('*')
      expect(result.options).toEqual({perspective: 'drafts'})
      expect(result.params).toEqual({slug: 'post'})
    })
  })

  describe('ignores non-$ non-perspective params', () => {
    it('ignores arbitrary query string keys', () => {
      const result = parseApiQueryString(qs('query=*&foo=bar&$slug=%22post%22'))
      expect(result.params).toEqual({slug: 'post'})
      expect(result.options).toEqual({})
    })
  })

  describe('full paste scenario (the reported bug)', () => {
    it('handles the exact URL from the bug report without throwing', () => {
      // /v2025-02-19/data/query/production?query=*[_type==$type]&$type=%7Bbad
      // After regex extraction, we get: query=*[_type==$type]&$type=%7Bbad
      const result = parseApiQueryString(qs('query=*%5B_type%3D%3D%24type%5D&$type=%7Bbad'))
      expect(result.query).toBe('*[_type==$type]')
      expect(result.params).toEqual({})
      expect(result.paramErrors).toHaveProperty('type')
      expect(result.paramErrors.type.value).toBe('{bad')
    })
  })
})

describe('buildRawParams', () => {
  it('returns empty template when no params and no errors', () => {
    expect(buildRawParams({}, {})).toBe('{\n  \n}')
  })

  it('returns pretty-printed JSON when all params are valid', () => {
    const result = buildRawParams({slug: 'post', limit: 10}, {})
    expect(result).toBe(JSON.stringify({slug: 'post', limit: 10}, null, 2))
  })

  it('includes invalid param values as-is when there are errors', () => {
    const errors: Record<string, ParamError> = {
      type: {value: '{bad', error: 'Unexpected token'},
    }
    const result = buildRawParams({}, errors)
    expect(result).toBe('{\n  "type": {bad\n}')
  })

  it('includes both valid and invalid params when mixed', () => {
    const errors: Record<string, ParamError> = {
      type: {value: '{bad', error: 'Unexpected token'},
    }
    const result = buildRawParams({slug: 'post'}, errors)
    expect(result).toBe('{\n  "slug": "post",\n  "type": {bad\n}')
  })

  it('produces a string that JSON5/JSON.parse cannot parse when errors exist', () => {
    const errors: Record<string, ParamError> = {
      type: {value: '{bad', error: 'Unexpected token'},
    }
    const result = buildRawParams({slug: 'post'}, errors)
    expect(() => JSON.parse(result)).toThrow()
  })

  it('produces valid JSON when all params are valid', () => {
    const params = {slug: 'post', limit: 10, nested: {a: 1}}
    const result = buildRawParams(params, {})
    expect(() => JSON.parse(result)).not.toThrow()
    expect(JSON.parse(result)).toEqual(params)
  })
})

describe('paste entry: parseApiQueryString + buildRawParams integration', () => {
  it('valid URL: query + params + perspective → clean state', () => {
    const qs_ = qs('query=*%5B_type%3D%3D%24type%5D&$type=%22post%22&perspective=published')
    const parsed = parseApiQueryString(qs_)
    const raw = buildRawParams(parsed.params, parsed.paramErrors)

    expect(parsed.query).toBe('*[_type==$type]')
    expect(parsed.params).toEqual({type: 'post'})
    expect(parsed.options).toEqual({perspective: 'published'})
    expect(parsed.paramErrors).toEqual({})
    // raw is valid JSON
    expect(() => JSON.parse(raw)).not.toThrow()
    expect(JSON.parse(raw)).toEqual({type: 'post'})
  })

  it('bug report URL: invalid $type → params editor shows error, no crash', () => {
    const qs_ = qs('query=*%5B_type%3D%3D%24type%5D&$type=%7Bbad')
    const parsed = parseApiQueryString(qs_)
    const raw = buildRawParams(parsed.params, parsed.paramErrors)

    expect(parsed.query).toBe('*[_type==$type]')
    expect(parsed.params).toEqual({})
    expect(parsed.paramErrors).toHaveProperty('type')
    // raw is intentionally broken JSON — the params editor will show an error
    expect(() => JSON.parse(raw)).toThrow()
    // the raw value is visible in the editor for the user to fix
    expect(raw).toContain('{bad')
  })

  it('mixed URL: valid $slug + invalid $filter → slug preserved, filter shown as error', () => {
    const qs_ = qs('$slug=%22post%22&$filter=%7Bbroken')
    const parsed = parseApiQueryString(qs_)
    const raw = buildRawParams(parsed.params, parsed.paramErrors)

    // Valid param is accessible for query execution
    expect(parsed.params).toEqual({slug: 'post'})
    // Invalid param is surfaced for the editor
    expect(parsed.paramErrors).toHaveProperty('filter')
    expect(parsed.paramErrors.filter.value).toBe('{broken')
    // raw shows both
    expect(raw).toContain('"slug"')
    expect(raw).toContain('{broken')
  })
})
