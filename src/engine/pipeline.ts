import { DocumentNode, buildDocument } from './document';
import type { Detector } from './detectors/detector';
import { LexiconDetector } from './detectors/lexiconDetector';
import { MetaDiscourseDetector } from './detectors/metaDetector';
import { MetricDetector } from './detectors/metricDetector';
import { PatternDetector } from './detectors/patternDetector';
import { RuleDetector } from './detectors/ruleDetector';
import { type GenreKit, genreKit } from './genre';
import { sanitize } from './hygiene';
import { intersectHidden } from './markdown';
import { ALL_PATTERNS } from './rules/allPatterns';
import { loadLexiconRules } from './rules/lexiconAdapter';
import { type Score, computeScore } from './score';
import type { DocumentWarning, Genre, Rule, Span } from './types';

export interface CheckContext {
  input: string;
  kit: GenreKit;
  rules: Map<string, Rule>;
  text?: string;
  doc?: DocumentNode;
  spans: Span[];
  warnings: DocumentWarning[];
}

export abstract class CheckHandler {
  private next?: CheckHandler;
  setNext(handler: CheckHandler): CheckHandler {
    this.next = handler;
    return handler;
  }
  handle(ctx: CheckContext): CheckContext {
    const out = this.process(ctx);
    return this.next ? this.next.handle(out) : out;
  }
  protected abstract process(ctx: CheckContext): CheckContext;
}

export class SanitizeHandler extends CheckHandler {
  protected process(ctx: CheckContext): CheckContext {
    return { ...ctx, text: sanitize(ctx.input) };
  }
}

export class SplitHandler extends CheckHandler {
  protected process(ctx: CheckContext): CheckContext {
    return { ...ctx, doc: buildDocument(ctx.text ?? '') };
  }
}

export class DetectHandler extends CheckHandler {
  constructor(private readonly detectors: Detector[]) {
    super();
  }
  protected process(ctx: CheckContext): CheckContext {
    const doc = ctx.doc!;
    const detectCtx = {
      doc,
      genre: ctx.kit.genre,
      selector: ctx.kit.createPrescriptionSelector(),
      thresholds: ctx.kit.createThresholds(),
    };
    const outs = this.detectors.map((d) => d.detect(detectCtx));
    return {
      ...ctx,
      spans: [...ctx.spans, ...outs.flatMap((o) => o.spans)],
      warnings: [...ctx.warnings, ...outs.flatMap((o) => o.warnings)],
    };
  }
}

export class MarkupExclusionHandler extends CheckHandler {
  protected process(ctx: CheckContext): CheckContext {
    const hidden = ctx.doc?.hidden ?? [];
    if (hidden.length === 0) return ctx;
    return { ...ctx, spans: ctx.spans.filter((span) => !intersectHidden(hidden, span.start, span.end)) };
  }
}

const QUOTE = /"[^"\n]{1,200}"|“[^”\n]{1,200}”|‘[^’\n]{1,200}’|「[^」\n]{1,200}」|『[^』\n]{1,200}』|(?<![A-Za-z0-9])'[^'\n]{1,200}'(?![A-Za-z0-9])/g;

export class QuoteExclusionHandler extends CheckHandler {
  protected process(ctx: CheckContext): CheckContext {
    const text = ctx.text ?? '';
    const quotes = [...text.matchAll(QUOTE)].map((m) => [m.index, m.index + m[0].length] as const);
    const spans = ctx.spans.filter((s) => s.source !== 'lexicon' || !quotes.some(([a, b]) => s.start >= a && s.start < b));
    return { ...ctx, spans };
  }
}

export class GenreExclusionHandler extends CheckHandler {
  protected process(ctx: CheckContext): CheckContext {
    const policy = ctx.kit.createExclusionPolicy();
    const spans = ctx.spans.filter((s) => {
      const rule = ctx.rules.get(s.ruleId);
      return !rule || !policy.skips(rule);
    });
    return { ...ctx, spans };
  }
}

export class MergeHandler extends CheckHandler {
  protected process(ctx: CheckContext): CheckContext {
    const seen = new Set<string>();
    const spans = ctx.spans
      .filter((s) => {
        const key = `${s.ruleId}:${s.start}:${s.end}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.start - b.start || b.end - a.end);
    for (const s of spans) ctx.doc!.sentenceAt(s.start)?.add(s);
    return { ...ctx, spans };
  }
}

export interface AnalysisResult {
  genre: Genre;
  text: string;
  doc: DocumentNode;
  spans: Span[];
  warnings: DocumentWarning[];
  score: Score;
  bodyChars: number;
  hasMarkup: boolean;
}

const lexiconRules = loadLexiconRules();

export function buildChain(detectors: Detector[]): CheckHandler {
  const head = new SanitizeHandler();
  head
    .setNext(new SplitHandler())
    .setNext(new DetectHandler(detectors))
    .setNext(new MarkupExclusionHandler())
    .setNext(new QuoteExclusionHandler())
    .setNext(new GenreExclusionHandler())
    .setNext(new MergeHandler());
  return head;
}

export function defaultDetectors(): Detector[] {
  return [new LexiconDetector(lexiconRules), new PatternDetector(ALL_PATTERNS), new MetricDetector(), new MetaDiscourseDetector()];
}

const ruleIndex = new Map<string, Rule>(lexiconRules.map((r) => [r.id, r]));
for (const p of ALL_PATTERNS) ruleIndex.set(p.id, { id: p.id, source: 'pattern', name: p.name, severity: p.severity, prescription: {}, skipGenres: p.skipGenres ?? [], restore: false, find: () => [] });

export function analyze(
  input: string,
  genre: Genre = '일반',
  detectors: Detector[] = defaultDetectors(),
  custom: readonly Rule[] = [],
): AnalysisResult {
  const all = custom.length > 0 ? [...detectors, new RuleDetector([...custom])] : detectors;
  const rules = custom.length > 0 ? new Map([...ruleIndex, ...custom.map((rule) => [rule.id, rule] as const)]) : ruleIndex;
  const ctx = buildChain(all).handle({ input, kit: genreKit(genre), rules, spans: [], warnings: [] });
  const doc = ctx.doc!;
  const text = ctx.text ?? '';
  const bodyChars = doc.bodyChars();
  return {
    genre,
    text,
    doc,
    spans: ctx.spans,
    warnings: ctx.warnings,
    score: computeScore(ctx.spans, bodyChars),
    bodyChars,
    hasMarkup: doc.hasMarkup,
  };
}
