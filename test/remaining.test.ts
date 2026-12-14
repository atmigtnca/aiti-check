import { describe, expect, it } from 'vitest';
import { hasRemaining, remainingLine, remainingRules, remainingSpans } from '../src/compare/remaining';
import { analyze } from '../src/engine/pipeline';

const WARNING_ONLY = '우리는 매일 노력합니다. 우리는 함께 성장합니다. 우리는 꾸준히 기여합니다. 우리는 크게 발전합니다.';
const SPANS_AND_WARNINGS = `이 문제에 있어 중요하다. ${WARNING_ONLY}`;

describe('비교 뒤 고친 글에 남은 AI 티', () => {
  it('규칙별로 세어 많은 순서로, 같으면 규칙 ID 순서로 늘어놓는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 또한, 운영에 있어 필요하다.', '일반');
    const remaining = remainingRules(result);
    expect(remaining.length).toBeGreaterThan(0);
    expect(remaining.reduce((n, rule) => n + rule.count, 0)).toBe(result.spans.length);
    for (let i = 1; i < remaining.length; i++) {
      const prev = remaining[i - 1];
      const cur = remaining[i];
      expect(prev.count > cur.count || (prev.count === cur.count && prev.ruleId < cur.ruleId)).toBe(true);
    }
  });

  it('걸린 곳이 없으면 빈 목록이다', () => {
    const result = analyze('오늘은 비가 온다.', '일반');
    expect(remainingRules(result)).toEqual([]);
    expect(remainingSpans(result)).toEqual([]);
  });

  it('걸린 구간을 글에서 나온 순서로 준다', () => {
    const result = analyze('이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다.', '일반');
    const spans = remainingSpans(result);
    expect(spans.length).toBeGreaterThan(1);
    for (let i = 1; i < spans.length; i++) expect(spans[i - 1].start).toBeLessThanOrEqual(spans[i].start);
  });

  it('문장별 지적은 없고 문서 경고만 남으면 경고 수와 이름을 알린다', () => {
    const result = analyze(WARNING_ONLY, '일반');
    expect(result.spans).toEqual([]);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(hasRemaining(result)).toBe(true);
    const line = remainingLine(result);
    expect(line).toContain(`문서 경고 ${result.warnings.length}건`);
    for (const warning of result.warnings) expect(line).toContain(warning.name);
    expect(line).not.toContain('남은 AI 티가 없습니다');
  });

  it('모두 무시했어도 문서 경고가 남으면 모두 무시했다고 단정하지 않는다', () => {
    const line = remainingLine(analyze(WARNING_ONLY, '일반'), 2);
    expect(line).not.toContain('모두 무시했습니다');
    expect(line).toContain('문서 경고');
  });

  it('문장별 지적과 문서 경고가 함께 남으면 둘 다 센다', () => {
    const result = analyze(SPANS_AND_WARNINGS, '일반');
    expect(result.spans.length).toBeGreaterThan(0);
    expect(result.warnings.length).toBeGreaterThan(0);
    const line = remainingLine(result);
    expect(line).toContain(`남은 걸린 곳 ${result.spans.length}개`);
    expect(line).toContain(`문서 경고 ${result.warnings.length}건`);
  });

  it('아무것도 남지 않았을 때만 남은 AI 티가 없다고 한다', () => {
    const clean = analyze('오늘은 비가 온다. 바람이 분다.', '일반');
    expect(hasRemaining(clean)).toBe(false);
    expect(remainingLine(clean)).toBe('고친 글에 남은 AI 티가 없습니다.');
    expect(remainingLine(clean, 2)).toContain('남은 AI 티를 모두 무시했습니다');
  });

  it('걸린 곳이 남고 무시한 지적이 있어도 무시 수를 밝힌다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.', '일반');
    expect(result.spans.length).toBeGreaterThan(0);
    const line = remainingLine(result, 2);
    expect(line).toContain(`남은 걸린 곳 ${result.spans.length}개`);
    expect(line).toContain('무시한 지적 2곳');
    expect(remainingLine(result)).not.toContain('무시한 지적');
  });

  it('문서 경고만 남고 무시한 지적이 있어도 무시 수를 밝힌다', () => {
    const line = remainingLine(analyze(WARNING_ONLY, '일반'), 3);
    expect(line).toContain('문서 경고');
    expect(line).toContain('무시한 지적 3곳');
    expect(line).not.toContain('모두 무시했습니다');
  });

  it('걸린 곳과 문서 경고가 함께 남으면 무시 수를 끝에 밝힌다', () => {
    const line = remainingLine(analyze(SPANS_AND_WARNINGS, '일반'), 1);
    expect(line).toContain('남은 걸린 곳');
    expect(line).toContain('문서 경고');
    expect(line).toContain('무시한 지적 1곳');
  });

  it('걸린 곳과 문서 경고가 함께 남으면 경고 이름을 적는다', () => {
    const result = analyze(SPANS_AND_WARNINGS, '일반');
    const line = remainingLine(result);
    for (const warning of result.warnings) expect(line).toContain(warning.name);
  });

  it('걸린 곳과 경고 이름과 무시 수가 한 줄에 함께 남는다', () => {
    const result = analyze(SPANS_AND_WARNINGS, '일반');
    const line = remainingLine(result, 2);
    for (const warning of result.warnings) expect(line).toContain(warning.name);
    expect(line).toContain('무시한 지적 2곳');
    expect(line.endsWith('무시한 지적 2곳 뺌')).toBe(true);
  });
});
