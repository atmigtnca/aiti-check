import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { AI_FORMULA_PROSE, HUMAN_BLOG_PROSE, HUMAN_MAIL_PROSE, HUMAN_PARAGRAPH_PROSE, HUMAN_PROSE } from './qualityCorpus';
import { POLITE_HUMAN_PROSE } from './politeCorpus';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';

const openerWarnings = (text: string, genre?: '일반' | '보고서') =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-META-OPEN');

const ROADMAP_AI =
  '이 글에서는 인공지능 협업 도구가 팀의 일하는 방식에 미치는 영향을 살펴보고자 합니다. 먼저 배경을 알아보고, 다음으로 현장 사례를 분석한 뒤, 마지막으로 시사점을 정리하겠습니다.';

describe('정중한 문체의 메타 예고', () => {
  it('합니다체로 예고한 첫 문장과 먼저·다음으로·마지막으로 로드맵 문장을 함께 짚는다', () => {
    const warnings = openerWarnings(ROADMAP_AI);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(2);
    expect(warnings[0].message).toContain('예고가 2문장');
  });

  it('본 보고서에서는으로 시작하는 논의 예고도 짚는다', () => {
    expect(openerWarnings('본 보고서에서는 국내 이중고용 실태를 분석하고 정책 대안을 논의하고자 합니다.')).toHaveLength(1);
  });

  it('로드맵 문장은 보고서 장르에서는 구조로 보고 짚지 않는다', () => {
    const text = '먼저 현황을 분석하고, 다음으로 원인을 검토한 뒤, 마지막으로 개선 방안을 제시하겠습니다.';
    expect(openerWarnings(text)).toHaveLength(1);
    expect(openerWarnings(text, '보고서')).toHaveLength(0);
  });

  it('과거 일화를 늘어놓는 먼저·다음으로·마지막으로는 로드맵으로 보지 않는다', () => {
    const text = '먼저 방을 정리하고, 다음으로 빨래를 널고, 마지막으로 저녁을 준비했다. 아이는 그 사이 거실에 그림을 그렸다.';
    expect(openerWarnings(text)).toHaveLength(0);
  });
});

describe('중요성을 부풀리는 상투 종결', () => {
  it('"무엇보다 중요하다"를 짚는다', () => {
    const result = analyze('또한, 다양한 이해관계자와의 협업이 무엇보다 중요하다.');
    expect(result.spans.map((span) => span.ruleId)).toContain('E-2');
  });

  it('"아무리 강조해도 지나치지 않다"를 짚는다', () => {
    const result = analyze('이 제도는 행정 절차를 넘어 우리 사회의 구조를 바꾸는 계기입니다. 그 의미는 아무리 강조해도 지나치지 않습니다.');
    expect(result.spans.map((span) => span.ruleId)).toContain('E-2');
  });

  it('인용 속 중요성 주장은 짚지 않는다', () => {
    const result = analyze('그는 "협업이 무엇보다 중요하다"고 말했다. 회의실은 조용했다.');
    expect(result.spans.map((span) => span.ruleId)).not.toContain('E-2');
  });

  it('상투형 AI 표본은 모두 어딘가 걸린다', () => {
    for (const text of AI_FORMULA_PROSE) {
      const result = analyze(text);
      expect(result.spans.length + result.warnings.length, text.slice(0, 24)).toBeGreaterThan(0);
    }
  });
});

describe('사람 글에서 새 형태의 오탐이 없는지', () => {
  const humanSets: readonly (readonly string[])[] = [
    HUMAN_PROSE,
    HUMAN_BLOG_PROSE,
    HUMAN_MAIL_PROSE,
    HUMAN_PARAGRAPH_PROSE,
    POLITE_HUMAN_PROSE,
    REALISTIC_HUMAN_PROSE,
  ];

  it('도입 예고 경고가 생기지 않는다', () => {
    for (const set of humanSets) for (const text of set) expect(openerWarnings(text), text.slice(0, 24)).toHaveLength(0);
  });

  it('중요성 부풀리기 규칙이 걸리지 않는다', () => {
    for (const set of humanSets)
      for (const text of set) expect(analyze(text).spans.map((span) => span.ruleId), text.slice(0, 24)).not.toContain('E-2');
  });
});
