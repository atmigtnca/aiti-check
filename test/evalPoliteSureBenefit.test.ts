import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('되겠죠 종결의 성과 예고와 단정', () => {
  it('발판이 되겠죠 종결도 A-35로 짚는다', () => {
    expect(hits('이 지원은 큰 도약의 발판이 되겠죠.', 'A-35')).toHaveLength(1);
  });

  it('핵심이 되겠죠 종결도 E-12로 짚는다', () => {
    expect(hits('데이터는 경영의 핵심이 되겠죠.', 'E-12')).toHaveLength(1);
  });

  it('기대되겠죠 종결도 A-30으로 짚는다', () => {
    expect(hits('좋은 결과가 있을 것으로 기대되겠죠.', 'A-30')).toHaveLength(1);
  });

  it('도움이 되겠죠 종결은 종전대로 E-1로 짚는다', () => {
    expect(hits('꾸준한 기록은 실력을 키우는 데 도움이 되겠죠.', 'E-1')).toHaveLength(1);
  });

  it('성과 예고 명사 없이 되겠죠만 쓴 문장은 짚지 않는다', () => {
    expect(hits('회의는 내일 열리겠죠.', 'A-35')).toEqual([]);
    expect(hits('회의는 내일 열리겠죠.', 'E-12')).toEqual([]);
    expect(hits('회의는 내일 열리겠죠.', 'A-30')).toEqual([]);
  });
});
