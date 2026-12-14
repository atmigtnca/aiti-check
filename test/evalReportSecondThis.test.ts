import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { WEIGHTS } from '../src/engine/score';

const ANNOUNCEMENT =
  '공정거래위원회는 대규모유통업자와 입점업체 간 거래에서 불공정 관행을 방지하고 입점업체의 권익을 보호하기 위해 유통업 분야 표준계약서를 개정하고 13일부터 보급한다고 밝혔다. 이번 개정은 최근 온라인 유통 비중이 커지면서 입점업체가 계약 과정에서 상대적으로 불리한 지위에 놓이는 사례가 늘고 있다는 현장의 의견을 반영했다. 개정된 표준계약서는 특약매입과 임대차의 두 가지 유형으로 나눠져 있다.';

const PLAIN_SECOND =
  '공정거래위원회는 대규모유통업자와 입점업체 간 거래에서 불공정 관행을 방지하고 입점업체의 권익을 보호하기 위해 유통업 분야 표준계약서를 개정하고 13일부터 보급한다고 밝혔다. 개정안은 최근 온라인 유통 비중이 커지면서 입점업체가 계약 과정에서 상대적으로 불리한 지위에 놓이는 사례가 늘고 있다는 현장의 의견을 반영했다. 개정된 표준계약서는 특약매입과 임대차의 두 가지 유형으로 나눠져 있다.';

describe('보고서 두 번째 문장 이번 시작 틀', () => {
  it('보고서에서 두 번째 문장이 이번으로 시작하면 무게 2 스팬으로 짚는다', () => {
    const span = analyze(ANNOUNCEMENT, '보고서').spans.find((s) => s.ruleId === 'M-SECOND-OPEN');
    expect(span).toBeDefined();
    expect(span?.weight).toBe(WEIGHTS.S2);
    expect(span?.severity).toBe('S2');
    expect(span?.text).toContain('이번 개정은');
  });

  it('두 번째 문장이 다른 낱말로 시작하면 짚지 않는다', () => {
    expect(analyze(PLAIN_SECOND, '보고서').spans.some((s) => s.ruleId === 'M-SECOND-OPEN')).toBe(false);
  });

  it('보고서가 아닌 장르에서는 같은 형을 짚지 않는다', () => {
    for (const genre of ['일반', '논문', '메일'] as const) {
      expect(analyze(ANNOUNCEMENT, genre).spans.some((s) => s.ruleId === 'M-SECOND-OPEN')).toBe(false);
    }
  });

  it('세 번째 문장이 이번으로 시작하면 짚지 않는다', () => {
    const text =
      '위원회는 표준계약서를 개정했다고 밝혔다. 개정안에는 특약매입 조항이 새로 들어갔다. 이번 개정은 현장의 의견을 반영한 것이다. 보급은 다음 달부터 시작된다.';
    expect(analyze(text, '보고서').spans.some((s) => s.ruleId === 'M-SECOND-OPEN')).toBe(false);
  });

  it('문장이 하나뿐이면 짚지 않고 처방이 구체적인 명칭을 가리킨다', () => {
    expect(analyze('이번 개정은 현장 의견을 반영했다.', '보고서').spans.some((s) => s.ruleId === 'M-SECOND-OPEN')).toBe(false);
    const span = analyze(ANNOUNCEMENT, '보고서').spans.find((s) => s.ruleId === 'M-SECOND-OPEN');
    expect(span?.prescription).toContain('구체적인 명칭');
  });
});
