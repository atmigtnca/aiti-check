import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { LATEST_AI_PROSE, LATEST_HUMAN_PROSE } from './latestAiProse';

const idsOf = (text: string, genre: '일반' | '보고서' = '일반'): string[] => analyze(text, genre).spans.map((span) => span.ruleId);

describe('요즘 짧은 AI 글 인식', () => {
  it('최신 AI 표본 열 편 모두에서 걸린 곳이나 경고를 찾는다', () => {
    const caught = LATEST_AI_PROSE.filter((text) => {
      const result = analyze(text);
      return result.spans.length > 0 || result.warnings.length > 0;
    });
    expect(caught).toHaveLength(LATEST_AI_PROSE.length);
  });

  it('사람이 쓴 구체적인 글 여섯 편에는 걸린 곳이 없다', () => {
    expect(LATEST_HUMAN_PROSE.flatMap((text) => analyze(text).spans)).toEqual([]);
  });

  it('활용형 "영향을 미칠"도 E-1로 짚는다', () => {
    expect(idsOf('이 정책은 지역 경제에 영향을 미칠 것이다.')).toContain('E-1');
    expect(idsOf('이 정책은 지역 경제에 영향을 미칠 수 있다.')).toContain('E-1');
  });

  it('"선택이 아닌 필수" 수사도 E-3로 짚는다', () => {
    expect(idsOf('데이터 기반 의사결정은 이제 선택이 아닌 필수다.', '보고서')).toContain('E-3');
    expect(idsOf('선택이 아닌 이유를 먼저 설명했다.', '보고서')).not.toContain('E-3');
  });

  it('"중요한 요소"와 "핵심 자산"도 E-7로 짚는다', () => {
    expect(idsOf('생산성은 우리 삶에서 매우 중요한 요소입니다.')).toContain('E-7');
    expect(idsOf('데이터는 이제 기업의 핵심 자산입니다.')).toContain('E-7');
    expect(idsOf('중요한 결정을 내렸다.')).not.toContain('E-7');
  });

  it('"결국 성과로 이어집니다" 단정도 E-9로 짚는다', () => {
    expect(idsOf('신뢰는 결국 성과로 이어집니다. 협력은 결국 신뢰로 이어집니다.')).toContain('E-9');
    expect(idsOf('그 일은 다음 회의로 이어졌다.')).not.toContain('E-9');
  });

  it('조사가 붙은 결말 시간어도 D-11로 짚되 구체적 시점과 몸짓은 넘긴다', () => {
    const ending = '첫 문장은 충분히 길게 적는다. 두 번째 문장도 충분히 길게 적는다. 세 번째 문장도 충분히 길게 적는다. 앞으로는 모든 산업이 이 흐름에 동참할 것입니다. 앞으로도 준비를 이어갈 것입니다.';
    expect(idsOf(ending)).toContain('D-11');
    expect(idsOf('첫 문장은 충분히 길게 적는다. 두 번째 문장도 충분히 길게 적는다. 세 번째 문장도 충분히 길게 적는다. 향후에는 규제가 완화될 전망이다. 앞으로도 흐름을 지켜볼 전망이다.')).toContain('D-11');
    expect(idsOf('첫 문장은 충분히 길게 적는다. 두 번째 문장도 충분히 길게 적는다. 세 번째 문장도 충분히 길게 적는다. 앞으로 3주 동안 준비한다.')).not.toContain('D-11');
    expect(idsOf('첫 문장은 충분히 길게 적는다. 두 번째 문장도 충분히 길게 적는다. 세 번째 문장도 충분히 길게 적는다. 앞으로 나아간다.')).not.toContain('D-11');
  });
});
