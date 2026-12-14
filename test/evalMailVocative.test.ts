import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' | '보고서' = '메일') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('메일 호명 나열 예식을 A-41로 짚음', () => {
  it('"존경하는 국민 여러분, 그리고"로 잇는 호명을 A-41로 짚는다', () => {
    expect(idsOf('존경하는 국민 여러분, 그리고 관계자 여러분께 안내드립니다.')).toContain('A-41');
    expect(idsOf('존경하는 국민 여러분, 그리고 의료계 관계자 여러분. 먼저 최근 상황을 설명드립니다.')).toContain('A-41');
  });

  it('"관계자 여러분께"로 끝나는 호명을 A-41로 짚는다', () => {
    expect(idsOf('국민 여러분과 관계자 여러분께 말씀드립니다. 최근 일부 차량에서 화재가 발생했습니다.')).toContain('A-41');
    expect(idsOf('자료를 준비해 주신 관계자 여러분께 깊이 감사드립니다.')).toContain('A-41');
    expect(idsOf('산업계와 통상 현장에서 애쓰고 계신 관계자 여러분께 새해 인사를 드립니다.')).toContain('A-41');
  });

  it('느낌표로 호명을 가르고 "여러분들께"로 적는 문장은 A-41로 짚지 않는다', () => {
    expect(idsOf('존경하는 국민 여러분! 그리고 존경하는 의료인 여러분! 코로나19 대응 현장에서 묵묵히 헌신해 주셔서 감사합니다.')).not.toContain('A-41');
    expect(idsOf('버스 업계 관계자 여러분들께 감사드립니다.')).not.toContain('A-41');
    expect(idsOf('의료계 관계자 여러분. 먼저 최근 상황을 설명드립니다.')).not.toContain('A-41');
  });

  it('메일이 아닌 글에서는 같은 호명을 A-41로 짚지 않는다', () => {
    expect(idsOf('존경하는 국민 여러분, 그리고 관계자 여러분께 안내드립니다.', '일반')).not.toContain('A-41');
    expect(idsOf('관계자 여러분께 안내드립니다.', '보고서')).not.toContain('A-41');
  });
});
