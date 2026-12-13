import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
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
