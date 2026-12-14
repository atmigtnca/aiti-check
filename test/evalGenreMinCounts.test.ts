import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const hitsOf = (text: string, genre: Genre, ruleId: string): string[] =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);

const D1_SINGLE = '결론적으로 이 방법이 낫다. 비용은 적게 든다.';
const D1_DOUBLE = '결론적으로 이 방법이 낫다. 요약하면 비용이 적게 든다.';
const E4_TWICE = '자료를 모은다. 이를 통해 흐름을 본다. 이를 바탕으로 다음 주를 정한다.';
const E4_THRICE = '자료를 모은다. 이를 통해 흐름을 본다. 이를 바탕으로 다음 주를 정한다. 이에 따라 일정이 잡힌다.';
const D2_SINGLE = '이 사안은 매우 중요하다. 예산을 먼저 확정한다.';
const D2_DOUBLE = '이 사안은 매우 중요하다. 결과 역시 매우 중요하다.';
const G1_TWICE = '수요가 늘어날 것으로 보인다. 공급도 늘어날 것으로 보인다. 일정은 확정됐다.';
const G1_THRICE = '수요가 늘어날 것으로 보인다. 공급도 늘어날 것으로 보인다. 인력도 늘어날 것으로 보인다. 일정은 확정됐다.';

describe('장르별 패턴 문턱', () => {
  it('논문에서는 결산 상투구가 한 번이면 걸리지 않고 두 번이면 걸린다', () => {
    expect(hitsOf(D1_SINGLE, '논문', 'D-1')).toEqual([]);
    expect(hitsOf(D1_DOUBLE, '논문', 'D-1')).toHaveLength(2);
  });

  it('결산 상투구 단발은 일반과 보고서에서는 여전히 걸린다', () => {
    expect(hitsOf(D1_SINGLE, '일반', 'D-1')).toHaveLength(1);
    expect(hitsOf(D1_SINGLE, '보고서', 'D-1')).toHaveLength(1);
  });

  it('일반에서는 지시어 연결이 두 번이면 걸리지 않고 세 번이면 걸린다', () => {
    expect(hitsOf(E4_TWICE, '일반', 'E-4')).toEqual([]);
    expect(hitsOf(E4_THRICE, '일반', 'E-4')).toHaveLength(3);
  });

  it('지시어 연결 두 번은 보고서에서는 여전히 걸린다', () => {
    expect(hitsOf(E4_TWICE, '보고서', 'E-4')).toHaveLength(2);
  });

  it('논문에서는 지시어 연결이 두 번이면 걸리지 않고 세 번이면 걸린다', () => {
    expect(hitsOf(E4_TWICE, '논문', 'E-4')).toEqual([]);
    expect(hitsOf(E4_THRICE, '논문', 'E-4')).toHaveLength(3);
  });

  it('보고서에서는 의의 과장이 한 번이면 걸리지 않고 두 번이면 걸린다', () => {
    expect(hitsOf(D2_SINGLE, '보고서', 'D-2')).toEqual([]);
    expect(hitsOf(D2_DOUBLE, '보고서', 'D-2')).toHaveLength(2);
  });

  it('의의 과장 단발은 일반에서는 여전히 걸린다', () => {
    expect(hitsOf(D2_SINGLE, '일반', 'D-2')).toHaveLength(1);
  });

  it('논문에서는 의의 과장이 한 번이면 걸리지 않고 두 번이면 걸린다', () => {
    expect(hitsOf(D2_SINGLE, '논문', 'D-2')).toEqual([]);
    expect(hitsOf(D2_DOUBLE, '논문', 'D-2')).toHaveLength(2);
  });

  it('논문에서는 주목할 만하다는 의의 과장이 한 번이면 걸리지 않는다', () => {
    expect(hitsOf('향가 연구에서 주목할 만하다. 자료를 더 모은다.', '논문', 'D-2')).toEqual([]);
  });

  it('보고서에서는 추측 종결이 두 번이면 걸리지 않고 세 번이면 걸린다', () => {
    expect(hitsOf(G1_TWICE, '보고서', 'G-1')).toEqual([]);
    expect(hitsOf(G1_THRICE, '보고서', 'G-1')).toHaveLength(3);
  });

  it('추측 종결 두 번은 일반에서도 걸리지 않고 세 번이면 걸린다', () => {
    expect(hitsOf(G1_TWICE, '일반', 'G-1')).toEqual([]);
    expect(hitsOf(G1_THRICE, '일반', 'G-1')).toHaveLength(3);
  });
});
