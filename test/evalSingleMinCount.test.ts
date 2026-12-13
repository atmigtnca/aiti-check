import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const ruleIdsOf = (text: string, ruleId: string): string[] =>
  analyze(text, '일반').spans.filter((span) => span.ruleId === ruleId).map((span) => span.ruleId);

describe('한 번이면 약한 지적을 두 번부터 세는 문턱', () => {
  it('이중 조사 결합 한 번은 세지 않음', () => {
    expect(ruleIdsOf('학교에서의 생활은 즐겁다.', 'A-19')).toEqual([]);
  });

  it('이중 조사 결합 두 번은 둘 다 S3로 셈', () => {
    const result = analyze('학교에서의 생활은 즐겁고 직장에서의 생활은 바쁘다.', '일반');
    expect(result.spans.filter((span) => span.ruleId === 'A-19').map((span) => [span.severity, span.weight])).toEqual([
      ['S3', 0],
      ['S3', 0],
    ]);
  });

  it('맺음말 시간어 한 번은 세지 않음', () => {
    expect(ruleIdsOf('자료를 검토했다. 결과를 정리했다. 일정을 확인했다. 향후 계획을 세웠다.', 'D-11')).toEqual([]);
  });

  it('맺음말 시간어 두 번은 둘 다 S3로 셈', () => {
    const result = analyze(
      '자료를 검토했다. 결과를 정리했다. 일정을 확인했다. 향후 계획을 세웠다. 앞으로도 꾸준히 점검할 것이다.',
      '일반',
    );
    expect(result.spans.filter((span) => span.ruleId === 'D-11').map((span) => [span.severity, span.weight])).toEqual([
      ['S3', 0],
      ['S3', 0],
    ]);
  });
});
