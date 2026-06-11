// Match `sid=` only when preceded by `#` (start of hash) or `&` (param separator)
// to avoid false matches on parameters like `xsid=` or `mysid=`
const sidPattern = /(^#|&)sid=([^&]{20,})(&?)/

function consumeSessionId(): string | undefined {
  // Are we in a browser-like environment?
  if (typeof window === 'undefined' || typeof window.location !== 'object') {
    return undefined
  }

  // Does the hash contain a valid session ID?
  const hash = window.location.hash

  const match = hash.match(sidPattern)
  if (!match) {
    return undefined
  }

  const sidParam = match[2]

  // Remove the parameter from the URL, preserving other hash params
  const newHash = hash.replace(
    sidPattern,
    (_m, prefix: string, _val: string, suffix: string) =>
      prefix === '#' ? '#' : suffix ? '&' : '',
  )
  const newUrl = new URL(window.location.href)
  newUrl.hash = newHash.length > 1 ? newHash : ''
  history.replaceState(null, '', newUrl)

  return sidParam
}

/**
 * Provides a workaround for https://github.com/vercel/next.js/issues/91819
 * Can be removed once that's fixed
 */
export function clearHashSessionId(): void {
  consumeSessionId()
}

// this module consumes the session ID as a side-effect as soon as its loaded
// to remove the session ID from the history (vs waiting to remove the sid hash
// until react mounts). Once it is consumed and loaded once, we don't want to
// keep it in-memory here, so we clear it out.
let sessionId = consumeSessionId()
export const getHashSessionId = (): string | undefined => {
  const id = sessionId
  if (id) {
    sessionId = undefined
  }
  return id
}
