import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_PROSE, HUMAN_REPORTED_PROSE } from './qualityCorpus';

const spansOf = (text: string, ruleId: string): string[] =>
  analyze(text)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => text.slice(span.start, span.end));

const HEDGE_ENDING_AI_PROSE = [
  '이번 협약을 통해 양 기관은 상호 협력을 강화하기로 했다. 이를 계기로 지역 사회 발전에 기여할 수 있을 것으로 기대되며, 앞으로도 긴밀한 협력이 이어질 전망이다. 많은 관심 부탁드립니다.',
  '이 보고서는 최근 시장 동향을 분석하고 향후 전망을 제시합니다. 주요 기업들의 실적이 개선되면서 시장 분위기가 회복되고 있으며, 투자 심리가 개선되고 있다. 전문가들은 내년에도 성장세가 이어질 것으로 보고 있다. 투자 심리도 내년에는 회복될 것으로 기대된다.',
  '이번 지원책으로 창업이 활성화될 것으로 기대된다. 앞으로도 일자리 창출이 늘어날 것으로 기대된다. 지역 센터는 다음 달에 문을 연다.',
];

const CONCRETE_FORECAST_HUMAN_PROSE = [
  '기상청은 내일 새벽부터 비가 올 것으로 전망했다. 강수량은 20밀리미터 안팎으로 예상된다.',
  '연구진은 지난해보다 수출이 늘 것으로 보고 있다. 다만 환율 변동이 변수로 남았다.',
  '할머니는 김장 때 고춧가루를 한 주먹 더 넣으셨다. 겨울이 오면 친척들이 모여 김치를 담근다.',
];

describe('전망·기대 마무리 상투어', () => {
  it('"수 있을 것으로 기대되며"와 "앞으로도 이어질 전망이다"를 A-26으로 짚는다', () => {
    expect(spansOf(HEDGE_ENDING_AI_PROSE[0]!, 'A-26')).toEqual(['있을 것으로 기대', '앞으로도 긴밀한 협력이 이어질 전망이다']);
  });

  it('"이어질 것으로 보고 있다"를 A-26으로 짚는다', () => {
    expect(spansOf(HEDGE_ENDING_AI_PROSE[1]!, 'A-26')).toEqual(['이어질 것으로 보', '될 것으로 기대']);
  });

  it('"활성화될 것으로 기대된다"를 A-26으로 짚는다', () => {
    expect(spansOf(HEDGE_ENDING_AI_PROSE[2]!, 'A-26')).toEqual(['될 것으로 기대', '앞으로도 일자리 창출이 늘어날 것으로 기대된다']);
  });

  it('출처와 수치가 붙은 사람 전망 문장은 A-26으로 짚지 않는다', () => {
    for (const text of CONCRETE_FORECAST_HUMAN_PROSE) {
      expect(spansOf(text, 'A-26'), text).toEqual([]);
    }
  });

  it('사람 표본 전체에서 A-26 전망·기대 형태 오탐이 없다', () => {
    for (const text of [...HUMAN_PROSE, ...HUMAN_REPORTED_PROSE]) {
      expect(spansOf(text, 'A-26'), text.slice(0, 30)).toEqual([]);
    }
  });
});
