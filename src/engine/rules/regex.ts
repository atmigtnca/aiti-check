export function compileRegexWithUnicodeFallback(source: string, extra = ''): RegExp {
  try {
    return new RegExp(source, 'u' + extra);
  } catch {
    return new RegExp(source, extra);
  }
}
