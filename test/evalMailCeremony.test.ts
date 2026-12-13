import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' = '메일') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('메일 예식 문구를 A-37로 짚음', () => {
  it('"간곡히 당부드립니다" 문장을 A-37로 짚는다', () => {
    expect(idsOf('국민 여러분께서 평온한 일상을 지켜 주시기를 간곡히 당부드립니다.')).toContain('A-37');
    expect(idsOf('국민 여러분께 간곡히 당부드립니다.')).toContain('A-37');
  });

  it('"말씀을 드리고자 합니다" 문장을 A-37로 짚는다', () => {
    expect(idsOf('이 자리를 빌려 무거운 마음으로 말씀을 드리고자 합니다.')).toContain('A-37');
    expect(idsOf('이번 결정에 대해 말씀을 드리고자 합니다.')).toContain('A-37');
  });

  it('예식 문구만으로 이룬 메일은 A-37이 여럿 걸려 등급 문턱을 넘는다', () => {
    const text =
      '이번 결정은 중대한 사안이므로 이 자리를 빌려 말씀을 드리고자 합니다. 국민 여러분께서 평온한 일상을 지켜 주시기를 간곡히 당부드립니다. 정부는 국민의 목소리에 귀 기울이며 책임을 다하겠습니다.';
    const result = analyze(text, '메일');
    expect(result.spans.filter((span) => span.ruleId === 'A-37')).toHaveLength(4);
    expect(result.score.grade).not.toBe('낮음');
  });

  it('간곡히 부탁드리거나 당부를 드리고자 하는 문장은 A-37로 짚지 않는다', () => {
    expect(idsOf('절차를 믿고 성원해 주실 것을 간곡히 부탁드립니다.')).not.toContain('A-37');
    expect(idsOf('여러분들께 몇 가지 당부를 드리고자 합니다.')).not.toContain('A-37');
    expect(idsOf('방향을 다시 한 번 확인해 드리고자 합니다.')).not.toContain('A-37');
    expect(idsOf('국민 여러분께서 협조해 주시기를 당부드립니다.')).not.toContain('A-37');
  });

  it('할 일을 구체적으로 적는 당부 문장은 A-37로 짚지 않는다', () => {
    expect(idsOf('행사 참석 여부를 5월 2일까지 회신해 주시기를 간곡히 부탁드립니다.')).not.toContain('A-37');
    expect(idsOf('변경된 일정을 안내해 드리고자 합니다. 일정은 문서에 적어 두었습니다.')).not.toContain('A-37');
  });
});
