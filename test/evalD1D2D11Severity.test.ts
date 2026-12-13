import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

describe('결산·의의 상투구와 결말 시간지평의 무게', () => {
  it('결론적으로 한 번은 S2로 셈', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    expect(result.spans.map((span) => [span.ruleId, span.severity, span.weight])).toEqual([['D-1', 'S2', 2]]);
  });

  it('매우 중요하다 한 번은 S2로 셈', () => {
    const result = analyze('이는 매우 중요하다.', '일반');
    expect(result.spans.map((span) => [span.ruleId, span.severity, span.weight])).toEqual([['D-2', 'S2', 2]]);
  });

  it('맺음말의 향후 한 번은 S3로 셈', () => {
    const result = analyze('자료를 검토했다. 결과를 정리했다. 일정을 확인했다. 향후 계획을 세웠다.', '일반');
    expect(result.spans.map((span) => [span.ruleId, span.severity, span.weight])).toEqual([['D-11', 'S3', 1]]);
  });
});
