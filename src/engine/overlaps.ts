interface Ranged {
  readonly start: number;
  readonly end: number;
  readonly weight: number;
}

export interface SpanGroup<T extends Ranged> {
  readonly leader: T;
  readonly members: readonly T[];
}

export function spanGroups<T extends Ranged>(spans: readonly T[]): SpanGroup<T>[] {
  const ordered = [...spans].sort((a, b) => a.start - b.start || b.end - a.end || b.weight - a.weight);
  const groups: { leader: T; members: T[] }[] = [];
  let enclosing: T | undefined;
  for (const span of ordered) {
    if (enclosing !== undefined && enclosing.start <= span.start && enclosing.end >= span.end) {
      const group = groups[groups.length - 1];
      if (span.weight > group.leader.weight) group.leader = span;
      group.members.push(span);
      continue;
    }
    groups.push({ leader: span, members: [span] });
    if (enclosing === undefined || span.end > enclosing.end) enclosing = span;
  }
  return groups;
}

export function distinctSpans<T extends Ranged>(spans: readonly T[]): T[] {
  return spanGroups(spans).map((group) => group.leader);
}
