import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' = '메일') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('예식 사과를 A-37로 짚음', () => {
  it('"이 자리를 빌려 먼저 깊이 사과드리며" 문장을 A-37로 짚는다', () => {
    expect(idsOf('이 자리를 빌려 먼저 깊이 사과드리며, 협조해 주신 시민 여러분께 감사의 말씀을 올립니다.')).toContain('A-37');
  });

  it('"다시 한번 깊이 사과드리며" 문장을 A-37로 짚는다', () => {
    expect(idsOf('다시 한번 깊이 사과드리며, 따뜻한 성원을 보내 주시기 바랍니다.')).toContain('A-37');
  });

  it('종결형으로 사과하는 문장은 A-37로 짚지 않는다', () => {
    expect(idsOf('불편을 드려 깊이 사과드립니다.')).not.toContain('A-37');
    expect(idsOf('이번 일로 심려를 끼쳐 드려 사과드립니다.')).not.toContain('A-37');
  });

  it('구체적인 사고를 적는 사과 문장은 A-37로 짚지 않는다', () => {
    expect(idsOf('개인정보 유출 사고를 일으켜 깊이 사과드리며 보상 계획을 발표했습니다.')).not.toContain('A-37');
    expect(idsOf('지연 운행으로 불편을 드려 깊이 사과드리며 일정을 조정했습니다.')).not.toContain('A-37');
  });
});
