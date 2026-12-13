import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

function hits(text: string, genre: Genre, ruleId: string): string[] {
  return analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

const definitions = '명목환율이 상승한다는 것은 자국 화폐의 가치가 외국 화폐보다 상대적으로 떨어지는 것을 의미한다. 실질환율이 상승한다는 것은 자국 상품의 가격이 외국 상품보다 상대적으로 떨어져 수출경쟁력이 상승함을 뜻한다.';
const restatements = '이는 규제가 더는 선택이 아님을 의미한다. 이것은 이번 결정이 기존 방향을 접는다는 뜻을 의미한다.';

describe('논문 용어 정의 문장의 L-53', () => {
  it('논문에서는 용어 정의 문장을 짚지 않는다', () => {
    expect(hits(definitions, '논문', 'L-53')).toEqual([]);
  });

  it('일반 글에서는 같은 정의 문장도 그대로 짚는다', () => {
    expect(hits(definitions, '일반', 'L-53').length).toBeGreaterThan(0);
  });

  it('논문에서도 앞 문장 되풀이형은 짚는다', () => {
    expect(hits(restatements, '논문', 'L-53').length).toBeGreaterThan(0);
  });

  it('정의 문장과 되풀이형이 섞이면 되풀이형만 짚는다', () => {
    const mixed = `${definitions} 이는 규제가 더는 선택이 아님을 의미한다.`;
    expect(hits(mixed, '논문', 'L-53')).toEqual(['이는 규제가 더는 선택이 아님을 의미한다']);
  });
});
