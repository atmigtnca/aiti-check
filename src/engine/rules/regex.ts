/** 원본 정규식을 JS로 컴파일한다. 'u' 플래그가 안 되는 식(L-04)은 플래그 없이 다시 시도한다. */
export function compileRegex(source: string, extra = ''): RegExp {
  try {
    return new RegExp(source, 'u' + extra);
  } catch {
    return new RegExp(source, extra);
  }
}
