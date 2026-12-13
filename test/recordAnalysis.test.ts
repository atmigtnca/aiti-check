import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { toCustomRule } from '../src/engine/rules/customRule';
import { reanalyzeRecord } from '../src/history/recordAnalysis';

const TEXT = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 운영에 있어 필요하다.';

describe('저장된 기록을 지금 규칙으로 다시 분석', () => {
  it('저장된 원문과 장르를 그대로 쓴다', () => {
    const result = reanalyzeRecord({ text: TEXT, genre: '일반' });
    const expected = analyze(TEXT, '일반');
    expect(result.text).toBe(TEXT);
    expect(result.genre).toBe('일반');
    expect(result.spans.length).toBe(expected.spans.length);
  });

  it('내 규칙을 함께 넣어 다시 분석한다', () => {
    const rule = toCustomRule({ id: 'zzq', name: '표시 규칙', pattern: 'zzq', prescription: '지운다', genre: '전체' });
    const withRule = reanalyzeRecord({ text: `${TEXT} zzq 표시.`, genre: '일반' }, [rule]);
    const without = reanalyzeRecord({ text: `${TEXT} zzq 표시.`, genre: '일반' });
    expect(withRule.spans.some((span) => span.source === 'custom')).toBe(true);
    expect(without.spans.some((span) => span.source === 'custom')).toBe(false);
    expect(withRule.spans.length).toBeGreaterThan(without.spans.length);
  });

  it('저장된 원문의 문서 경고를 지금 규칙으로 다시 낸다', () => {
    const text = '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.';
    const result = reanalyzeRecord({ text, genre: '일반' });
    expect(result.warnings.map((warning) => warning.id)).toContain('M-SAME-ENDING');
    expect(result.warnings[0]?.message).toContain('같은 종결어미');
  });

  it('글이 문자열이 아니거나 장르가 없으면 빈 글을 일반으로 다시 분석한다', () => {
    expect(reanalyzeRecord(null as unknown as { text: string; genre: '일반' }).spans).toEqual([]);
    expect(reanalyzeRecord({ text: null as unknown as string, genre: '일반' }).spans).toEqual([]);
    expect(reanalyzeRecord({ text: 42 as unknown as string, genre: '일반' }).spans).toEqual([]);
    const badGenre = reanalyzeRecord({ text: TEXT, genre: '없는장르' as unknown as '일반' }, null as unknown as []);
    expect(badGenre.genre).toBe('일반');
    expect(badGenre.spans.length).toBe(analyze(TEXT, '일반').spans.length);
  });

  it('장르에 따라 걸린 곳 수가 달라질 수 있음을 그대로 반영한다', () => {
    const text = '이 결과는 매우 중요하다. 또한, 우리는 이를 통해 알 수 있다.';
    expect(reanalyzeRecord({ text, genre: '일반' }).genre).toBe('일반');
    expect(reanalyzeRecord({ text, genre: '보고서' }).genre).toBe('보고서');
  });
});
