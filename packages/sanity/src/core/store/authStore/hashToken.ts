export const consumeHashToken = (): string | undefined => {
  if (typeof window === 'undefined' || typeof window.location !== 'object') {
    return undefined
  }

  // Match `token=` only when preceded by `#` (start of hash) or `&` (param separator)
  // to avoid false matches on parameters like `notoken=` or `mytoken=`
  const tokenPattern = /(^#|&)token=([^&]{32,})(&?)/
  const match = window.location.hash.match(tokenPattern)
  if (!match) {
    return undefined
  }

  const tokenParam = match[2]

  // Remove the token from URL for security, preserving other hash params
  const newHash = window.location.hash.replace(
    tokenPattern,
    (_m, prefix: string, _val: string, suffix: string) =>
      prefix === '#' ? '#' : suffix ? '&' : '',
  )
  const newUrl = new URL(window.location.href)
  newUrl.hash = newHash.length > 1 ? newHash : ''
  history.replaceState(null, '', newUrl)

  return tokenParam
}
