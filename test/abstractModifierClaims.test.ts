import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const e6Texts = (text: string, genre: '일반' | '보고서' | '메일' = '일반'): string[] =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === 'E-6')
    .map((span) => span.text);

describe('추상 수식어 E-6의 부사·고유명사 제외', () => {
  it('부사로 쓴 전략적은 명사를 꾸민 것으로 세지 않는다', () => {
    expect(e6Texts('그는 전주기 지원을 강화하는 전략을 전략적으로 추진한다.', '일반')).toEqual([]);
    expect(e6Texts('기관은 사업을 혁신적으로 운영해 왔다.')).toEqual([]);
  });

  it('고유명사와 정책 기조명은 추상 수식으로 세지 않는다', () => {
    expect(e6Texts('포괄적경제동반자협정에 가입하기로 했다.', '메일')).toEqual([]);
    expect(e6Texts('창의적인 젊은이들과 혁신적 성장을 지원하여 미디어 산업 육성을 돕는다.', '보고서')).toEqual([]);
  });

  it('명사를 꾸민 추상 수식은 그대로 짚는다', () => {
    expect(e6Texts('이번 개편은 혁신적인 변화를 가져왔다.')).toEqual(['혁신적인 변화를']);
    expect(e6Texts('협동조합이 지속가능한 성장을 이루도록 돕는다.', '보고서')).toEqual(['지속가능한 성장을']);
    expect(e6Texts('전략적 선택으로 비용을 줄였다.')[0]).toContain('전략적 선택');
  });
});
