import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_PROSE, HUMAN_MAIL_PROSE } from './qualityCorpus';
import { LATEST_HUMAN_PROSE } from './latestAiProse';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';
import { POLITE_HUMAN_PROSE } from './politeCorpus';
import { ASPIRATION_AI_PROSE, ASPIRATION_HUMAN_PROSE } from './aspirationCorpus';

const NEW_RULES = ['A-35', 'A-36', 'A-37', 'A-38'];
const newHits = (text: string, genre: '일반' | '메일' = '일반') =>
  analyze(text, genre)
    .spans.filter((span) => NEW_RULES.includes(span.ruleId))
    .map((span) => span.ruleId);

describe('구호로 끝나는 마무리', () => {
  it('겨냥한 AI 글은 모두 새 규칙으로 짚는다', () => {
    const missed = ASPIRATION_AI_PROSE.filter((text) => newHits(text).length === 0);
    expect(missed).toEqual([]);
  });

  it('구체적인 사실을 담은 사람 글은 새 규칙으로 짚지 않는다', () => {
    for (const text of ASPIRATION_HUMAN_PROSE) expect(newHits(text), text).toEqual([]);
  });

  it('기존 사람 글 표본에서 새 규칙이 걸리지 않는다', () => {
    const humans = [
      ...HUMAN_PROSE,
      ...HUMAN_MAIL_PROSE,
      ...LATEST_HUMAN_PROSE,
      ...REALISTIC_HUMAN_PROSE,
      ...POLITE_HUMAN_PROSE,
    ];
    for (const text of humans) expect(newHits(text), text).toEqual([]);
  });

  it('"밑거름" 예고는 지난 일을 적은 문장을 건너뛴다', () => {
    expect(newHits('그 경험은 팀에 밑거름이 되었다. 지금도 교육 자료에 남아 있다.')).toEqual([]);
    expect(newHits('이번 교육은 다음 단계를 준비하는 밑거름이 될 것입니다.')).toEqual(['A-35']);
  });

  it('"만들어 가는" 뒤에 구체적인 것이 오면 짚지 않는다', () => {
    expect(newHits('주민이 직접 만들어 가는 축제가 다섯 해째 이어지고 있다.')).toEqual([]);
    expect(newHits('모두가 함께 만들어 가는 미래가 필요합니다.')).toEqual(['A-36']);
  });

  it('"변화의 시작"은 지난 일로 적으면 짚지 않는다', () => {
    expect(newHits('변화의 시작은 작은 발견이었다. 창고에서 재고 목록을 찾았다.')).toEqual([]);
    expect(newHits('한 걸음씩 나아가는 작은 실천이 변화의 시작입니다.')).toEqual(['A-37']);
  });

  it('"결국 핵심은"은 논문 장르에서 건너뛴다', () => {
    const text = '결국 핵심은 사람과 사람 사이의 신뢰입니다.';
    expect(newHits(text)).toEqual(['A-38']);
    expect(analyze(text, '논문').spans.map((span) => span.ruleId)).not.toContain('A-38');
  });
});
