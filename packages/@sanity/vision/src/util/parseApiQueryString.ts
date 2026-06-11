export interface ParsedApiQueryString {
  query: string
  params: Record<string, unknown>
  options: Record<string, string>
  /**
   * Raw (pre-JSON.parse) string values for every `$`-prefixed parameter.
   * Used to reconstruct an editable params string when some values contain invalid JSON.
   */
  rawParamEntries: Record<string, string>
}

export function parseApiQueryString(qs: URLSearchParams): ParsedApiQueryString {
  const params: Record<string, unknown> = {}
  const options: Record<string, string> = {}
  const rawParamEntries: Record<string, string> = {}

  for (const [key, value] of qs.entries()) {
    if (key[0] === '$') {
      const paramName = key.slice(1)
      rawParamEntries[paramName] = value
      try {
        params[paramName] = JSON.parse(value)
      } catch {
        // Keep the raw string so the params editor can display the invalid value
        params[paramName] = value
      }
      continue
    }

    if (key === 'perspective') {
      options[key] = value
      continue
    }
  }

  return {query: qs.get('query') || '', params, options, rawParamEntries}
}

/**
 * Build an editable params string from raw param entries.
 * Invalid JSON values appear verbatim so the params editor can surface errors.
 */
export function buildRawParams(rawParamEntries: Record<string, string>): string {
  const keys = Object.keys(rawParamEntries)
  if (keys.length === 0) return '{\n  \n}'
  return `{\n${keys.map((k) => `  "${k}": ${rawParamEntries[k]}`).join(',\n')}\n}`
}
