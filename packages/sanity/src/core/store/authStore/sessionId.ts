// Requires `sid=` to be preceded by `#` (start of hash) or `&` (param separator)
// so that similar param names like `xsid` or `mysid` don't match.
const sidPattern = /(^#|&)sid=([^&]{20,})&?/

function consumeSessionId(): string | undefined {
  // Are we in a browser-like environment?
  if (typeof window === 'undefined' || typeof window.location !== 'object') {
    return undefined
  }

  // Does the hash contain a valid session ID?
  const hash = window.location.hash

  // The first group is the prefix (`#` or `&`), the second group is the actual value.
  const [, , sidParam] = hash.match(sidPattern) || []
  if (!sidParam) {
    return undefined
  }

  // Remove the parameter from the URL, preserving the leading `#` when sid is the first hash param.
  const newHash = hash.replace(sidPattern, '$1').replace(/^#&/, '#')
  const finalHash = newHash === '#' ? '' : newHash
  const newUrl = new URL(window.location.href)
  newUrl.hash = finalHash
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
