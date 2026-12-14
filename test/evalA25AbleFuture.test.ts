import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('돋보일 수 있을 것입니다 같은 미래형도 A-25로 짚음', () => {
  it('"돋보일 수 있을 것입니다"를 짚는다', () => {
    expect(hits('새 인터페이스는 전문가 사이에서 돋보일 수 있을 것입니다.', 'A-25')).toHaveLength(1);
  });

  it('"사랑을 받을 수 있을 것입니다"와 "주목을 받을 수 있을 겁니다"를 짚는다', () => {
    expect(hits('이 책은 많은 독자에게 사랑을 받을 수 있을 것입니다.', 'A-25')).toHaveLength(1);
    expect(hits('이 제품은 젊은 층에게 주목을 받을 수 있을 겁니다.', 'A-25')).toHaveLength(1);
  });

  it('종전 형태는 그대로 짚는다', () => {
    expect(hits('새 인터페이스가 돋보일 수 있습니다.', 'A-25')).toHaveLength(1);
    expect(hits('이 책은 많은 관심을 받을 것입니다.', 'A-25')).toHaveLength(1);
  });

  it('완곡한 가능형과 사실 문장은 짚지 않는다', () => {
    expect(hits('이 책은 호평을 받을 수도 있습니다.', 'A-25')).toEqual([]);
    expect(hits('이 자료는 학생들이 참고할 수 있을 것입니다.', 'A-25')).toEqual([]);
  });
});
