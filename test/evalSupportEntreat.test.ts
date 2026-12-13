import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' = '메일') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('지지 호소 부탁을 A-37로 짚음', () => {
  it('"믿어 주시기를 간곡히 부탁드립니다" 문장을 A-37로 짚는다', () => {
    expect(idsOf('국민 여러분께서 정부를 믿어 주시기를 간곡히 부탁드립니다.')).toContain('A-37');
    expect(idsOf('국민 여러분께서 정부를 믿어주시기를 간곡히 부탁드립니다.')).toContain('A-37');
  });

  it('"함께해 주시기를 간곡히 부탁드립니다" 문장을 A-37로 짚는다', () => {
    expect(idsOf('국민 여러분께서 힘을 내시고 함께해 주시기를 간곡히 부탁드립니다.')).toContain('A-37');
  });

  it('"지켜봐 주시기를 간곡히 부탁드립니다" 문장을 A-37로 짚는다', () => {
    expect(idsOf('최선을 다하는 모습을 지켜봐 주시기를 간곡히 부탁드립니다.')).toContain('A-37');
  });

  it('사람 글의 간곡한 부탁 변형은 A-37로 짚지 않는다', () => {
    expect(idsOf('절차를 믿고 성원해 주실 것을 간곡히 부탁드립니다.')).not.toContain('A-37');
    expect(idsOf('대승적 차원의 결단을 내려주시길 간곡히 부탁드립니다.')).not.toContain('A-37');
    expect(idsOf('국민 여러분께 간곡히 부탁드립니다.')).not.toContain('A-37');
  });

  it('할 일을 적는 구체적인 부탁 문장은 A-37로 짚지 않는다', () => {
    expect(idsOf('행사 참석 여부를 5월 2일까지 회신해 주시기를 간곡히 부탁드립니다.')).not.toContain('A-37');
    expect(idsOf('신청서를 5월 2일까지 제출해 주시기를 간곡히 부탁드립니다.')).not.toContain('A-37');
  });
});
