import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { ruleCatalog } from '../src/engine/rules/catalog';
import { HUMAN_BLOG_PROSE, HUMAN_PARAGRAPH_PROSE, HUMAN_PROSE } from './qualityCorpus';
import { REALISTIC_AI_PROSE, REALISTIC_HUMAN_PROSE } from './realisticCorpus';

const CLAIM_IDS = ['E-1', 'E-2', 'E-3', 'E-4', 'E-5', 'E-6', 'E-7', 'E-8', 'E-9', 'E-10'];

const claimIdsOf = (text: string, genre: '일반' | '논문' | '보고서' | '메일' = '일반'): string[] =>
  analyze(text, genre)
    .spans.map((span) => span.ruleId)
    .filter((id) => CLAIM_IDS.includes(id));

describe('상투적 주장·판단 규칙', () => {
  it('요즘 AI가 쓴 문체 표본 여덟 편을 모두 짚는다', () => {
    const caught = REALISTIC_AI_PROSE.filter((text) => {
      const result = analyze(text);
      return result.spans.length > 0 || result.warnings.length > 0;
    });
    expect(caught).toHaveLength(REALISTIC_AI_PROSE.length);
  });

  it('사람이 쓴 표본에는 새 규칙이 하나도 걸리지 않는다', () => {
    const human = [...HUMAN_PROSE, ...HUMAN_BLOG_PROSE, ...HUMAN_PARAGRAPH_PROSE, ...REALISTIC_HUMAN_PROSE];
    expect(human.flatMap((text) => claimIdsOf(text))).toEqual([]);
  });

  it('규칙마다 대표 문장에서 걸린다', () => {
    const cases: [string, string][] = [
      ['E-1', '이 정책은 지역 경제에 직접적인 영향을 미친다.'],
      ['E-2', '취침 전에는 기기를 멀리하는 것이 좋다.'],
      ['E-3', '정부의 지원이 필요하다. 정부의 지원이 필요하다. 정부의 지원이 필요하다.'],
      ['E-4', '자료를 모은다. 이를 통해 흐름을 본다. 이를 바탕으로 다음 주를 정한다. 이에 따라 방향이 정해진다.'],
      ['E-5', '많은 사람들이 이 제품을 쓴다. 대부분의 기업이 같은 방식을 택했다.'],
      ['E-6', '이번 개편은 혁신적인 변화를 가져왔다.'],
      ['E-7', '취업난은 청년들의 삶의 질을 떨어뜨리는 주요 요인이다.'],
      ['E-8', '현장의 목소리를 들은 점에서 의미가 있다.'],
      ['E-9', '비용 증가로 이어질 수 있다. 인원 감소로 이어질 수 있다.'],
      ['E-10', '소비자들은 친환경 제품을 선호하는 경향이 뚜렷해지고 있다. 구매자들은 친환경 제품을 선호하는 경향이 뚜렷해지고 있다. 기업들은 친환경 제품을 선호하는 경향이 뚜렷해지고 있다.'],
    ];
    for (const [id, text] of cases) expect({ id, ids: claimIdsOf(text) }).toEqual({ id, ids: expect.arrayContaining([id]) });
  });

  it('긍정적 영향은 D-13 하나로만 세고 점수를 두 번 물지 않는다', () => {
    const result = analyze('이 사업은 지역 경제에 긍정적인 영향을 미쳤다.');
    expect(result.spans.map((span) => span.ruleId)).toEqual(['D-13']);
  });

  it('지시어 연결과 일반화 주어는 두 번 이상일 때만 짚는다', () => {
    expect(claimIdsOf('자료를 모은다. 이를 통해 흐름을 본다.')).toEqual([]);
    expect(claimIdsOf('많은 사람들이 이 제품을 쓴다. 값이 싸다.')).toEqual([]);
  });

  it('논문 장르에서는 영향·판단·수식어 규칙을 건너뛴다', () => {
    const text = REALISTIC_AI_PROSE[3];
    expect(claimIdsOf(text, '논문')).toEqual(['E-3']);
    expect(claimIdsOf(text, '일반')).toEqual(expect.arrayContaining(['E-6']));
    expect(claimIdsOf(text, '일반')).not.toContain('E-3');
    const outlook = '노동력 부족은 비용 증가로 이어질 수 있다. 복지 비용 증가로 이어질 수 있다.';
    expect(claimIdsOf(outlook, '일반')).toEqual(expect.arrayContaining(['E-9']));
    expect(claimIdsOf(outlook, '논문')).not.toContain('E-9');
  });

  it('규칙 목록에 새 패턴 열 개가 처방과 함께 들어간다', () => {
    const rules = ruleCatalog('일반');
    const added = rules.filter((rule) => CLAIM_IDS.includes(rule.id));
    expect(added.map((rule) => rule.id)).toEqual(CLAIM_IDS);
    expect(added.every((rule) => rule.kind === '패턴' && rule.prescription.length >= 20)).toBe(true);
  });

  it('논문 규칙 목록은 건너뛰는 장르를 표시한다', () => {
    const skipped = ruleCatalog('논문').filter((rule) => rule.id === 'E-1');
    expect(skipped[0]?.skipGenres).toEqual(['논문']);
  });
});
