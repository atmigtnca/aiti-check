import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const hitsOf = (text: string, genre: Genre, ruleId: string): string[] =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);

const E3_ONCE = '지원이 필요하다는 의견이 나왔다. 일정은 다음 주에 확정된다.';
const E3_TWICE = '지원이 필요하다는 의견이 나왔다. 대책이 마련돼야 한다는 목소리도 있다. 일정은 확정된다.';
const E3_THRICE = '지원이 필요하다는 의견이 나왔다. 대책이 강화돼야 한다는 목소리도 있다. 투자가 확대돼야 일정이 잡힌다.';
const E10_ONCE = '사용자가 늘어나고 있다. 다음 분기 일정은 확정됐다.';
const E10_TWICE = '사용자가 늘어나고 있다. 문의가 증가하고 있다. 일정은 확정됐다.';
const E10_THRICE = '사용자가 늘어나고 있다. 문의가 증가하고 있다. 방문자가 증가하고 있다. 일정은 확정됐다.';

describe('일반 장르의 약한 신호 문턱', () => {
  it('일반에서는 해법 상투구가 두 번이면 걸리지 않고 세 번이면 걸린다', () => {
    expect(hitsOf(E3_TWICE, '일반', 'E-3')).toEqual([]);
    expect(hitsOf(E3_THRICE, '일반', 'E-3')).toHaveLength(3);
  });

  it('해법 상투구 한 번은 보고서에서는 여전히 걸린다', () => {
    expect(hitsOf(E3_ONCE, '보고서', 'E-3')).toHaveLength(1);
  });

  it('일반에서는 추세 단정이 두 번이면 걸리지 않고 세 번이면 걸린다', () => {
    expect(hitsOf(E10_TWICE, '일반', 'E-10')).toEqual([]);
    expect(hitsOf(E10_THRICE, '일반', 'E-10')).toHaveLength(3);
  });

  it('추세 단정 한 번은 보고서에서는 여전히 걸린다', () => {
    expect(hitsOf(E10_ONCE, '보고서', 'E-10')).toHaveLength(1);
  });

  it('논문에서는 추세 단정을 여전히 짚지 않는다', () => {
    expect(hitsOf(E10_THRICE, '논문', 'E-10')).toEqual([]);
  });
});
