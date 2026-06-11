export interface ParamError {
  /** The raw (unparsed) value from the URL */
  value: string
  /** The JSON.parse error message */
  error: string
}

export interface ParsedApiQueryString {
  query: string
  params: Record<string, unknown>
  options: Record<string, string>
  /** Parameters whose values could not be parsed as JSON */
  paramErrors: Record<string, ParamError>
}

export function parseApiQueryString(qs: URLSearchParams): ParsedApiQueryString {
  const params: Record<string, unknown> = {}
  const options: Record<string, string> = {}
  const paramErrors: Record<string, ParamError> = {}

  for (const [key, value] of qs.entries()) {
    if (key[0] === '$') {
      const paramName = key.slice(1)
      try {
        params[paramName] = JSON.parse(value)
      } catch (err) {
        paramErrors[paramName] = {
          value,
          error: err instanceof Error ? err.message : String(err),
        }
      }
      continue
    }

    if (key === 'perspective') {
      options[key] = value
      continue
    }
  }

  return {query: qs.get('query') || '', params, options, paramErrors}
}

/**
 * Build a raw params string suitable for the params editor.
 *
 * - When all params are valid, produces pretty-printed JSON (matching the
 *   original `JSON.stringify(params, null, 2)` behavior).
 * - When some params failed to parse, the invalid values are included as-is
 *   so the editor displays a JSON error that the user can correct.
 * - When there are no params at all, returns the default empty template.
 */
export function buildRawParams(
  params: Record<string, unknown>,
  paramErrors: Record<string, ParamError>,
): string {
  const errorEntries = Object.entries(paramErrors)

  // No errors: use standard JSON formatting
  if (errorEntries.length === 0) {
    if (Object.keys(params).length === 0) {
      return '{\n  \n}'
    }
    return JSON.stringify(params, null, 2)
  }

  // Has errors: include valid params as JSON and invalid params as raw values
  const lines: string[] = []
  for (const [key, value] of Object.entries(params)) {
    lines.push(`  ${JSON.stringify(key)}: ${JSON.stringify(value)}`)
  }
  for (const [key, {value}] of errorEntries) {
    lines.push(`  ${JSON.stringify(key)}: ${value}`)
  }

  return `{\n${lines.join(',\n')}\n}`
}
