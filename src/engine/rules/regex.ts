export function compileRegexWithUnicodeFallback(source: string, extra = ''): RegExp {
  const flags = typeof extra === 'string' ? extra : '';
  if (typeof source !== 'string') return new RegExp('(?!)', flags);
  try {
    return new RegExp(source, 'u' + flags);
  } catch {
    return new RegExp(source, flags);
  }
}
