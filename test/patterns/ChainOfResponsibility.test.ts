import { describe, expect, it } from 'vitest';
import { genreKit } from '../../src/engine/genre';
import { CheckHandler, GenreExclusionHandler, QuoteExclusionHandler, SanitizeHandler, type CheckContext } from '../../src/engine/pipeline';
import type { Rule, Span } from '../../src/engine/types';

function baseContext(overrides: Partial<CheckContext> = {}): CheckContext {
  return {
    input: '',
    kit: genreKit('일반'),
    rules: new Map(),
    spans: [],
    warnings: [],
    ...overrides,
  };
}

function spanOf(source: Span['source'], start: number, end: number, ruleId = 'X-1'): Span {
  return {
    ruleId,
    source,
    name: '표본',
    start,
    end,
    text: '',
    weight: 1,
    prescription: '',
  };
}

class RecordingHandler extends CheckHandler {
  constructor(
    private readonly label: string,
    private readonly log: string[],
  ) {
    super();
  }
  protected process(ctx: CheckContext): CheckContext {
    this.log.push(this.label);
    return ctx;
  }
}

describe('Chain of Responsibility 단계 실행', () => {
  it('사슬은 단계 순서를 지켜 문맥을 넘긴다', () => {
    const log: string[] = [];
    const head = new RecordingHandler('첫째', log);
    head.setNext(new RecordingHandler('둘째', log)).setNext(new RecordingHandler('셋째', log));
    head.handle(baseContext());
    expect(log).toEqual(['첫째', '둘째', '셋째']);
  });

  it('위생 처리 단계는 입력만 정리한다', () => {
    const out = new SanitizeHandler().handle(baseContext({ input: '\uFEFF가\u00A0나\r\n다' }));
    expect(out.text).toBe('가 나\n다');
  });

  it('인용 제외 단계는 직접 인용 안의 어휘 지적만 뺀다', () => {
    const text = '그는 "잠재력"이라 썼다.';
    const insideLexicon = spanOf('lexicon', 4, 7);
    const outsideLexicon = spanOf('lexicon', 0, 2, 'X-2');
    const insidePattern = spanOf('pattern', 5, 7, 'X-3');
    const out = new QuoteExclusionHandler().handle(
      baseContext({ input: text, text, spans: [insideLexicon, outsideLexicon, insidePattern] }),
    );
    expect(out.spans.map((span) => span.ruleId)).toEqual(['X-2', 'X-3']);
  });

  it('장르 제외 단계는 장르 키트의 제외 정책이 건너뛴 규칙만 뺀다', () => {
    const skipped: Rule = {
      id: 'SKIP-1',
      source: 'lexicon',
      name: '건너뛸 규칙',
      prescription: {},
      skipGenres: ['일반'],
      restore: false,
      find: () => [],
    };
    const kept: Rule = { ...skipped, id: 'KEEP-1', skipGenres: [] };
    const out = new GenreExclusionHandler().handle(
      baseContext({
        rules: new Map([
          [skipped.id, skipped],
          [kept.id, kept],
        ]),
        spans: [spanOf('lexicon', 0, 1, 'SKIP-1'), spanOf('lexicon', 2, 3, 'KEEP-1')],
      }),
    );
    expect(out.spans.map((span) => span.ruleId)).toEqual(['KEEP-1']);
  });
});
