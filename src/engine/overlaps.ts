interface Ranged {
  readonly start: number;
  readonly end: number;
  readonly weight: number;
}

export function distinctSpans<T extends Ranged>(spans: readonly T[]): T[] {
  const ordered = [...spans].sort((a, b) => a.start - b.start || b.end - a.end || b.weight - a.weight);
  const kept: T[] = [];
  let enclosing: T | undefined;
  for (const span of ordered) {
    if (enclosing !== undefined && enclosing.start <= span.start && enclosing.end >= span.end) {
      if (span.weight > enclosing.weight) kept[kept.length - 1] = span;
      continue;
    }
    kept.push(span);
    if (enclosing === undefined || span.end > enclosing.end) enclosing = span;
  }
  return kept;
}
