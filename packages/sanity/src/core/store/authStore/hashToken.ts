export const consumeHashToken = (): string | undefined => {
  if (typeof window === 'undefined' || typeof window.location !== 'object') {
    return undefined
  }

  // Token pattern used for extracting tokens from URL hash.
  // Requires `token=` to be preceded by `#` (start of hash) or `&` (param separator)
  // so that similar param names like `notoken` or `mytoken` don't match.
  const tokenPattern = /(^#|&)token=([^&]{32,})&?/
  const [, , tokenParam] = window.location.hash.match(tokenPattern) || []
  if (!tokenParam) {
    return undefined
  }

  // Remove the token from URL for security.
  // Replace preserves the leading `#` when the token is the first hash param.
  const newHash = window.location.hash.replace(tokenPattern, '$1').replace(/^#&/, '#')
  const finalHash = newHash === '#' ? '' : newHash
  const newUrl = new URL(window.location.href)
  newUrl.hash = finalHash
  history.replaceState(null, '', newUrl)

  return tokenParam
}
