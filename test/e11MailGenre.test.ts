import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre?: '메일' | '일반' | '논문') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('E-11 추상 변화 동사의 장르 제외', () => {
  it('메일의 구체적 행동 서술은 E-11로 짚지 않는다', () => {
    expect(idsOf('의료체계를 정비하기 위해 접종을 가속화하고 있습니다.', '메일')).not.toContain('E-11');
    expect(idsOf('보건의료 산업을 더욱 고도화할 것인지를 고민하고 있습니다.', '메일')).not.toContain('E-11');
  });

  it('같은 문장을 일반 글에서는 E-11로 짚는다', () => {
    expect(idsOf('의료체계를 정비하기 위해 접종을 가속화하고 있습니다.', '일반')).toContain('E-11');
  });

  it('논문의 추상 변화 동사는 E-11로 짚는다', () => {
    expect(idsOf('이 양식은 극적 긴장감을 극대화한다는 점에서 독창적이다.', '논문')).toContain('E-11');
  });
});
