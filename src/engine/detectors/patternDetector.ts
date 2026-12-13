import { spanWeight } from '../score';
import type { PatternSpec } from '../rules/patternSpec';
import { koreanFormMatches } from '../rules/politeFold';
import { TaxonomyRuleAdapter } from '../rules/patternAdapter';
import type { MatchRange, Rule, Severity } from '../types';
import { type DetectContext, type Detector, type DetectorOutput, toSpan } from './detector';

export class PatternDetector implements Detector {
  readonly name = 'pattern';
  private readonly compiled: { pattern: PatternSpec; rule: Rule }[];

  constructor(patterns: readonly PatternSpec[]) {
    this.compiled = patterns.map((pattern) => ({ pattern, rule: new TaxonomyRuleAdapter(pattern).toRule() }));
  }

  detect(ctx: DetectContext): DetectorOutput {
    const spans = this.compiled.flatMap(({ pattern: p, rule }) => {
      const min = ctx.thresholds.patternMinCount[p.id] ?? p.minCount;
      const all = koreanFormMatches(rule, ctx.doc.matchText)
        .filter((m) => !matchesContext(p.excludeContext, ctx.doc.matchText, m.start, m.end))
        .map((m) => ({ ...ctx.doc.originalRange(m.start, m.end), display: ctx.doc.matchText.slice(m.start, m.end) }))
        .filter((m) => withinPatternScope(p, ctx, m.start));
      let hits: (MatchRange & { display: string })[];
      if (p.scope === 'paragraph') {
        hits = ctx.doc.paragraphs.flatMap((para) => {
          const inPara = all.filter((m) => m.start >= para.start && m.start < para.end);
          return inPara.length >= min ? inPara : [];
        });
      } else {
        hits = all.length >= min ? all : [];
      }
      const firstHitSkipRaw = ctx.thresholds.patternFirstHitSkip?.[p.id] ?? 0;
      const firstHitSkip = Number.isFinite(firstHitSkipRaw) ? Math.min(hits.length, Math.max(0, Math.trunc(firstHitSkipRaw))) : 0;
      const skippedHits = hits.slice(firstHitSkip);
      const countedHits = p.maxCount === undefined ? skippedHits : skippedHits.slice(0, Math.max(0, Math.trunc(p.maxCount)));
      const escalated: Severity = p.escalatingSeverity?.find((s) => countedHits.length >= s.atLeast)?.severity ?? p.severity;
      const stepDown = ctx.thresholds.patternSeverityStepDown?.[p.id] ?? 0;
      const fewStepDown = ctx.thresholds.patternSeverityStepDownWhenAtMost?.[p.id];
      const fewSteps = fewStepDown && countedHits.length <= fewStepDown.atMost && Number.isFinite(fewStepDown.steps) ? Math.max(0, Math.trunc(fewStepDown.steps)) : 0;
      const steps = (Number.isFinite(stepDown) ? Math.max(0, Math.trunc(stepDown)) : 0) + fewSteps;
      const steppedIndex = Math.min(SEVERITY_ORDER.length - 1, SEVERITY_ORDER.indexOf(escalated) + steps);
      const cap = ctx.thresholds.patternSeverityCap?.[p.id];
      const capIndex = cap ? SEVERITY_ORDER.indexOf(cap) : -1;
      const severity: Severity = SEVERITY_ORDER[capIndex >= 0 ? Math.max(steppedIndex, capIndex) : steppedIndex] ?? escalated;
      return countedHits.map((m) => toSpan(rule, m.start, m.end, ctx, spanWeight({ source: 'pattern', severity }), severity, m.display));
    });
    return { spans, warnings: [] };
  }
}

const SEVERITY_ORDER: readonly Severity[] = ['S1', 'S2', 'S3'];
const EXCLUDE_CONTEXT_CHARS = 12;
const SENTENCE_LEADING_MARKS = /[\s([{\u201c\u201d\u2018\u2019\u300c\u300d\u300e\u300f\u3010\u3011\u3008\u3009\u300a\u300b\uff08\uff09\uff3b\uff3d\uff5b\uff5d"'’)\]}\u2014\u2013\u2015]/;
const excludeContexts = new Map<string, RegExp>();

function compiledExclude(source: string): RegExp {
  const cached = excludeContexts.get(source);
  if (cached !== undefined) return cached;
  const compiled = new RegExp(source);
  excludeContexts.set(source, compiled);
  return compiled;
}

function matchesContext(source: string | undefined, text: string, start: number, end: number): boolean {
  if (source === undefined) return false;
  return compiledExclude(source).test(text.slice(Math.max(0, start - EXCLUDE_CONTEXT_CHARS), end + EXCLUDE_CONTEXT_CHARS));
}

function withinPatternScope(pattern: PatternSpec, ctx: DetectContext, start: number): boolean {
  if (pattern.positionFrom !== undefined) {
    const prose = ctx.doc.proseSentences();
    const sentence = ctx.doc.sentenceAt(start);
    const index = sentence === undefined ? -1 : prose.indexOf(sentence);
    const sentenceRatio = index / Math.max(1, prose.length - 1);
    const charRatio = start / Math.max(1, ctx.doc.text.length);
    if (index < 0 || (sentenceRatio < pattern.positionFrom && charRatio < pattern.positionFrom)) return false;
  }
  if (!pattern.requiresSentenceStart) return true;
  let before = start - 1;
  while (before >= 0 && SENTENCE_LEADING_MARKS.test(ctx.doc.text[before] ?? '')) before--;
  return before < 0 || /[.!?]/.test(ctx.doc.text[before] ?? '');
}
