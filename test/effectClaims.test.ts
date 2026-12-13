import { describe, expect, it } from 'vitest';
import { GENRES } from '../src/engine/types';
import { analyze } from '../src/engine/pipeline';
import { LATEST_AI_PROSE, LATEST_HUMAN_PROSE } from './latestAiProse';
import {
  HUMAN_MAIL_PROSE,
  HUMAN_PROSE,
  HUMAN_REPORTED_PROSE,
} from './qualityCorpus';

const EFFECT_CLAIM_IDS = ['E-12', 'E-13', 'E-14', 'E-15', 'E-16', 'E-17'];

function effectClaims(text: string, genre: '일반' | '메일' | '보고서' | '논문' = '일반'): string[] {
  return analyze(text, genre)
    .spans.filter((span) => EFFECT_CLAIM_IDS.includes(span.ruleId))
    .map((span) => `${span.ruleId}:${span.text}`);
}

describe('효능·정의 단정 패턴', () => {
  it('무엇이 기본·조건이라고 단정하는 문장을 짚는다', () => {
    expect(effectClaims('수면은 건강 관리의 기본입니다')).toEqual(['E-12:수면은 건강 관리의 기본입니다']);
    expect(effectClaims('지속가능성은 이제 기업의 생존 조건입니다')).toEqual([
      'E-12:지속가능성은 이제 기업의 생존 조건입니다',
    ]);
  });

  it('근거 없이 효능을 동사 하나로 단정하는 문장을 짚는다', () => {
    expect(effectClaims('열린 소통은 팀의 신뢰를 높입니다')).toEqual(['E-13:소통은 팀의 신뢰를 높입니다']);
    expect(effectClaims('데이터 활용 능력이 경쟁력을 좌우합니다')).toEqual(['E-13:능력이 경쟁력을 좌우합니다']);
  });

  it('작은 것이 큰 결과를 만든다는 격언을 짚고 논문에서는 건너뛴다', () => {
    expect(effectClaims('작은 습관이 큰 차이를 만듭니다')).toEqual(['E-14:작은 습관이 큰 차이를 만듭니다']);
    expect(effectClaims('작은 습관이 큰 차이를 만든다', '논문')).toEqual([]);
  });

  it('효과 기대와 수단을 통한 가능성만 말하는 문장을 짚는다', () => {
    expect(effectClaims('기업 입장에서도 비용 절감 효과를 기대할 수 있습니다')).toEqual([
      'E-15:효과를 기대할 수 있습니다',
    ]);
    expect(effectClaims('이를 통해 일과 삶의 균형을 맞출 수 있습니다')).toEqual([
      'E-16:이를 통해 일과 삶의 균형을 맞출 수 있습니다',
    ]);
  });

  it('할 수 있다로 쓴 절차 안내는 가능형으로 짚지 않는다', () => {
    expect(effectClaims('온라인을 통해 무료로 참석할 수 있다')).toEqual([]);
    expect(effectClaims('채널을 통해서 영상으로 직접 확인 할 수 있다')).toEqual([]);
  });

  it('이끌다로 쓴 사실 보고와 요구는 효능 단정으로 짚지 않는다', () => {
    expect(effectClaims('농축수산물 가격이 전체적인 물가 상승을 이끌었다')).toEqual([]);
    expect(effectClaims('국회가 소통을 통해서 합의를 이끌어 내야합니다')).toEqual([]);
  });

  it('중요성이 더 커진다고만 말하는 문장을 짚는다', () => {
    expect(effectClaims('교사의 역할은 더욱 중요해질 것입니다')).toEqual(['E-17:역할은 더욱 중요해질']);
    expect(effectClaims('회의에서 중요한 결정을 미뤘다')).toEqual([]);
  });

  it('사실·수치·경험을 적은 문장은 단정으로 짚지 않는다', () => {
    expect(effectClaims('지난달 매출은 7% 줄었다')).toEqual([]);
    expect(effectClaims('수면 시간은 사람마다 다르다')).toEqual([]);
    expect(effectClaims('이를 통해 결과를 다음 날 공유했다')).toEqual([]);
    expect(effectClaims('효과를 확인할 수 있는 지표를 정했다')).toEqual([]);
  });

  it('사람이 쓴 표본에는 장르와 관계없이 새 규칙이 걸리지 않는다', () => {
    const humans = [...LATEST_HUMAN_PROSE, ...HUMAN_PROSE, ...HUMAN_MAIL_PROSE, ...HUMAN_REPORTED_PROSE];
    const found = humans.flatMap((text) => GENRES.flatMap((genre) => effectClaims(text, genre)));
    expect(found).toEqual([]);
  });

  it('고정 AI 표본 열 편 가운데 아홉 편을 새 규칙으로 짚는다', () => {
    const hit = LATEST_AI_PROSE.filter((text) => effectClaims(text).length > 0);
    expect(hit).toHaveLength(9);
  });

  it('고정 AI 표본 서른세 문장 가운데 지적이 없는 문장을 다섯 개 이하로 둔다', () => {
    const uncovered = LATEST_AI_PROSE.flatMap((text) => {
      const result = analyze(text);
      return text
        .split(/(?<=[.!?])\s+/)
        .filter((sentence) => !result.spans.some((span) => sentence.includes(span.text)));
    });
    expect(uncovered.length).toBeLessThanOrEqual(5);
  });
});
