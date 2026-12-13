import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { LexiconRuleAdapter, lexiconEntries } from '../src/engine/rules/lexiconAdapter';
import { HUMAN_BLOG_PROSE, HUMAN_PROSE } from './qualityCorpus';

const x16 = (text: string) => analyze(text).spans.filter((span) => span.ruleId === 'X-16');

describe('되풀이할 때만 짚는 권고 말투', () => {
  it('한 번만 쓴 권고는 걸리지 않는다', () => {
    expect(x16('함께 쓰는 규칙을 정하는 편이 낫다.')).toEqual([]);
  });

  it('한 글에서 두 번 쓰면 두 곳 모두 짚는다', () => {
    expect(x16('먼저 작은 범위에서 시작하는 편이 좋습니다. 결과는 따로 저장해 두는 편이 낫다.').map((span) => span.text)).toEqual([
      '편이 좋',
      '편이 낫',
    ]);
  });

  it('되풀이 조건이 없는 어휘는 한 번만 나와도 걸린다', () => {
    const text = '불평등이라는 렌즈로 보면 이 정책은 다르게 읽힌다.';
    expect(analyze(text).spans.filter((span) => span.ruleId === 'L-17')).toHaveLength(1);
  });

  it('한 번의 조언을 쓴 사람 블로그 문단에는 걸린 곳이 없다', () => {
    expect(HUMAN_BLOG_PROSE.flatMap((text) => analyze(text).spans)).toEqual([]);
  });
});

describe('단발을 두는 조건부 어휘', () => {
  it('일반 글에서 한 번 쓴 "그야말로"는 걸리지 않는다', () => {
    expect(analyze('그야말로 재수가 좋았다.').spans.filter((span) => span.ruleId === 'SM-02')).toEqual([]);
  });

  it('일반 글에서 두 번 쓰면 두 곳 모두 짚는다', () => {
    expect(analyze('그야말로 재수가 좋았다. 그야말로 기분이 좋았다.').spans.filter((span) => span.ruleId === 'SM-02').map((span) => span.text)).toEqual([
      '그야말로',
      '그야말로',
    ]);
  });

  it('보고서에서는 한 번만 써도 짚는다', () => {
    expect(analyze('그야말로 재수가 좋았다.', '보고서').spans.filter((span) => span.ruleId === 'SM-02')).toHaveLength(1);
  });

  it('고전 산문 표본에는 이제 걸린 곳이 없다', () => {
    expect(HUMAN_PROSE.flatMap((text) => analyze(text).spans)).toEqual([]);
  });
});

describe('두 번 이상일 때만 짚는 부사', () => {
  it('일반 글에서 한 번 쓴 "동시에"·"흥미롭게도"는 걸리지 않는다', () => {
    expect(analyze('동시에 예산도 늘렸다.').spans.filter((span) => span.ruleId === 'L-87')).toEqual([]);
    expect(analyze('흥미롭게도 결과는 반대였다.').spans.filter((span) => span.ruleId === 'L-79')).toEqual([]);
  });

  it('같은 글에서 두 번 쓰면 두 곳 모두 짚는다', () => {
    expect(analyze('동시에 예산도 늘렸다. 동시에 인력도 충원했다.').spans.filter((span) => span.ruleId === 'L-87')).toHaveLength(2);
    expect(analyze('흥미롭게도 결과는 반대였다. 흥미롭게도 다음 날에도 같았다.').spans.filter((span) => span.ruleId === 'L-79')).toHaveLength(2);
  });

  it('"중요하게도"는 한 번만 써도 짚는다', () => {
    expect(analyze('중요하게도 이 기준은 예외가 없다.').spans.filter((span) => span.ruleId === 'L-79')).toHaveLength(1);
  });
});

const SINGLE_USE_ENTRIES = [
  ['L-06', '기대와 현실 사이의 틈을 메우는 것이 제도다.'],
  ['L-20', '이 기업의 성장 궤적을 따라가 보면 답이 보인다.'],
  ['L-24', '이 연구는 기술과 인문학의 교차점에 서 있다.'],
  ['L-31', 'AI의 약속과 위험을 함께 봐야 한다.'],
  ['L-44', '플랫폼과 창작자 사이의 권력 역학이 바뀌었다.'],
  ['L-45', '성장이 모두를 이롭게 한다는 서사가 흔들린다.'],
  ['L-53', '이는 규제가 더는 선택이 아님을 의미한다.'],
  ['L-59', '이 기술은 노동시장에 심오한 영향을 미친다.'],
  ['L-65', '기술이 우리의 미래를 형성한다.'],
] as const;

const FOLLOW_UP = ' 다른 문장도 이어집니다. 세 번째 문장입니다.';

describe('단발은 두고 되풀이할 때만 짚는 표현', () => {
  it.each(SINGLE_USE_ENTRIES)('%s를 한 번만 쓴 문단은 짚지 않는다', (ruleId, sentence) => {
    expect(analyze(`${sentence}${FOLLOW_UP}`).spans.filter((span) => span.ruleId === ruleId)).toEqual([]);
  });

  it.each(SINGLE_USE_ENTRIES)('%s를 같은 글에서 두 번 쓰면 두 곳 모두 짚는다', (ruleId, sentence) => {
    expect(analyze(`${sentence} ${sentence}${FOLLOW_UP}`).spans.filter((span) => span.ruleId === ruleId)).toHaveLength(2);
  });

  it.each(SINGLE_USE_ENTRIES)('%s 규칙 자체는 한 번 나온 표현도 찾는다', (ruleId, sentence) => {
    const entry = lexiconEntries.find((candidate) => candidate.id === ruleId)!;
    expect(new LexiconRuleAdapter(entry).toRule().find(sentence)).toHaveLength(1);
  });

  it('논문에서 서사를 건너뛰는 장르 제외는 그대로다', () => {
    expect(analyze(`${SINGLE_USE_ENTRIES[5][1]} ${SINGLE_USE_ENTRIES[5][1]}`, '논문').spans.filter((span) => span.ruleId === 'L-45')).toEqual([]);
  });
});
