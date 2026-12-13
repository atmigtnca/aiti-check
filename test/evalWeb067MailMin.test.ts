import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string, genre?: Parameters<typeof analyze>[1]): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('메일에서 한 번만 쓴 가시화·꼽힌다', () => {
  it('메일에서 "가시화하겠습니다"를 한 번만 쓰면 짚지 않는다', () => {
    expect(hits('내년에는 정책 성과를 가시화하겠습니다. 관련 자료는 첨부파일을 확인해 주시기 바랍니다.', 'WEB-067', '메일')).toEqual([]);
  });

  it('메일에서 "로 꼽힙니다"를 한 번만 쓰면 짚지 않는다', () => {
    expect(hits('이 사업은 대표 사례로 꼽힙니다. 자세한 일정은 회신으로 알려 주시기 바랍니다.', 'WEB-067', '메일')).toEqual([]);
  });

  it('메일에서 두 번 쓰면 두 곳 모두 짚는다', () => {
    expect(hits('올해 성과를 가시화하고 내년에 사업을 가시화하겠습니다.', 'WEB-067', '메일')).toHaveLength(2);
  });

  it('일반 글에서 한 번만 써도 종전대로 짚는다', () => {
    expect(hits('성과가 가시화되면서 관심 사업이 늘었다.', 'WEB-067', '일반')).toHaveLength(1);
  });

  it('보고서에서 한 번만 써도 종전대로 짚는다', () => {
    expect(hits('이 사업은 대표 사례로 꼽힌다.', 'WEB-067', '보고서')).toHaveLength(1);
  });
});
