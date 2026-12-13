import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { hitDigest } from '../src/prompt/hitDigest';
import { spanKey } from '../src/prompt/promptBuilder';

const TEXT = '결론적으로 좋다. 이 문제에 있어 중요하다.';

describe('저장 기록을 지금 규칙으로 다시 검사한 복사문', () => {
  it('다시 검사했음을 머리에 밝혀 저장 당시 점수와 다를 수 있음을 알린다', () => {
    const result = analyze(TEXT, '일반');
    const header = hitDigest(result, new Set(), { reanalyzed: true }).split('\n')[0];
    expect(header).toContain('지금 규칙으로 다시 검사함');
  });

  it('다시 검사 표시가 없으면 머리에 그 말을 만들지 않는다', () => {
    const result = analyze(TEXT, '일반');
    expect(hitDigest(result).split('\n')[0]).not.toContain('지금 규칙으로 다시 검사함');
    expect(hitDigest(result, new Set(), { reanalyzed: false }).split('\n')[0]).not.toContain('지금 규칙으로 다시 검사함');
  });

  it('무시한 지적이 있어도 다시 검사 표시를 함께 남긴다', () => {
    const result = analyze(TEXT, '일반');
    const header = hitDigest(result, new Set([spanKey(result.spans[0]!)]), { reanalyzed: true }).split('\n')[0];
    expect(header).toContain('지금 규칙으로 다시 검사함');
    expect(header).toContain('무시로 뺀 지적 1개');
  });

  it('걸린 항목이 없어도 다시 검사 표시를 남긴다', () => {
    const result = analyze('오늘은 비가 온다. 바람도 분다.', '일반');
    const header = hitDigest(result, new Set(), { reanalyzed: true }).split('\n')[0];
    expect(header).toContain('지금 규칙으로 다시 검사함');
    expect(header).toContain('걸린 곳 0개');
  });
});
