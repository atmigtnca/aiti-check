import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function ruleIds(text: string) {
  return analyze(text, '일반').spans.map((span) => span.ruleId);
}

describe('관심을 받을 것입니다 같은 미래 수신 종결', () => {
  it('많은 관심을 받을 것입니다와 호평을 받을 거예요를 A-25로 짚는다', () => {
    expect(ruleIds('이 제품은 많은 관심을 받을 것입니다.')).toContain('A-25');
    expect(ruleIds('출시작은 호평을 받을 거예요.')).toContain('A-25');
  });

  it('인정을 받을 겁니다와 돋보일 수 있습니다도 A-25로 짚는다', () => {
    expect(ruleIds('이 방식은 인정을 받을 겁니다.')).toContain('A-25');
    expect(ruleIds('이 디자인은 돋보일 수 있습니다.')).toContain('A-25');
  });

  it('인권이 보장받을 것입니다와 글씨가 돋보일 수 있게 키웠다는 A-25로 걸지 않는다', () => {
    expect(ruleIds('인권이 보장받을 것입니다.')).not.toContain('A-25');
    expect(ruleIds('글씨가 돋보일 수 있게 키웠습니다.')).not.toContain('A-25');
  });

  it('돋보입니다와 주목을 받고 있다는 종전대로 A-25로 짚는다', () => {
    expect(ruleIds('이 색은 돋보입니다.')).toContain('A-25');
    expect(ruleIds('이 작품은 주목을 받고 있습니다.')).toContain('A-25');
  });
});
