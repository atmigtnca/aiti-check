import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { ruleCatalog } from '../src/engine/rules/catalog';
import { HUMAN_BLOG_PROSE, HUMAN_PARAGRAPH_PROSE, HUMAN_PROSE } from './qualityCorpus';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';
import { RHETORIC_AI_SAMPLES, RHETORIC_HUMAN_SAMPLES } from './rhetoricCorpus';

const RHETORIC_IDS = ['K-1', 'K-2', 'K-3', 'K-4', 'K-5', 'K-6', 'K-7'];

const rhetoricIdsOf = (text: string, genre: '일반' | '논문' | '보고서' | '메일' = '일반'): string[] =>
  analyze(text, genre)
    .spans.map((span) => span.ruleId)
    .filter((id) => RHETORIC_IDS.includes(id));

describe('수사 상투어 규칙', () => {
  it('유행어와 과장으로 쓴 AI 표본 여섯 편을 새 규칙이 모두 짚는다', () => {
    const caught = RHETORIC_AI_SAMPLES.filter((text) => rhetoricIdsOf(text).length > 0);
    expect(caught).toHaveLength(RHETORIC_AI_SAMPLES.length);
  });

  it('사람이 쓴 표본에는 새 수사 규칙이 하나도 걸리지 않는다', () => {
    const human = [...HUMAN_PROSE, ...HUMAN_BLOG_PROSE, ...HUMAN_PARAGRAPH_PROSE, ...REALISTIC_HUMAN_PROSE, ...RHETORIC_HUMAN_SAMPLES];
    expect(human.flatMap((text) => rhetoricIdsOf(text))).toEqual([]);
  });

  it('규칙마다 대표 문장에서 걸린다', () => {
    const cases: [string, string][] = [
      ['K-1', '이제 보안은 필수가 아니라 선택이 되었다.'],
      ['K-2', '이 변화의 크기는 아무리 강조해도 지나치지 않다.'],
      ['K-3', '이 기술은 시장의 패러다임 전환을 이끌었다.'],
      ['K-4', '그의 글은 문제의 본질을 꿰뚫는 분석을 보여 준다.'],
      ['K-5', '갈등을 풀려면 균형 잡힌 시각이 필요하다.'],
      ['K-6', '이번 판결은 우리에게 깊은 의미를 새겼다.'],
      ['K-7', '돌봄 노동의 중요성이 대두되고 있다.'],
    ];
    for (const [id, text] of cases) expect({ id, ids: rhetoricIdsOf(text) }).toEqual({ id, ids: expect.arrayContaining([id]) });
  });

  it('새 규칙이 기존 규칙과 같은 구간을 겹치지 않는다', () => {
    const texts = [...RHETORIC_AI_SAMPLES, '이제 보안은 선택이 아닌 필수다.'];
    for (const text of texts) {
      const spans = analyze(text, '일반').spans;
      const exactOverlaps = spans.filter(
        (span) =>
          RHETORIC_IDS.includes(span.ruleId) &&
          spans.some((other) => other !== span && !RHETORIC_IDS.includes(other.ruleId) && other.start === span.start && other.end === span.end),
      );
      expect(exactOverlaps).toEqual([]);
    }
  });

  it('논문 장르에서는 부상 상투어를 건너뛴다', () => {
    const text = '돌봄 노동의 중요성이 대두되고 있다. 이 연구는 표본이 작다.';
    expect(rhetoricIdsOf(text, '논문')).toEqual([]);
    expect(rhetoricIdsOf(text, '일반')).toEqual(['K-7']);
  });

  it('규칙 목록에 새 패턴 일곱 개가 처방과 함께 들어간다', () => {
    const added = ruleCatalog('일반').filter((rule) => RHETORIC_IDS.includes(rule.id));
    expect(added.map((rule) => rule.id)).toEqual(RHETORIC_IDS);
    expect(added.every((rule) => rule.kind === '패턴' && rule.prescription.length >= 20)).toBe(true);
  });
});
