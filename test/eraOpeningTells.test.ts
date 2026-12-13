import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { ruleCatalog } from '../src/engine/rules/catalog';
import { HUMAN_BLOG_PROSE, HUMAN_MAIL_PROSE, HUMAN_PARAGRAPH_PROSE, HUMAN_PROSE, HUMAN_REPORTED_PROSE } from './qualityCorpus';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';

const spansOf = (text: string, ruleId: string): string[] =>
  analyze(text, '일반')
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => text.slice(span.start, span.end));

const ERA_OPENING = /시대/;

const HUMAN_ALL = [...HUMAN_PROSE, ...HUMAN_BLOG_PROSE, ...HUMAN_PARAGRAPH_PROSE, ...HUMAN_REPORTED_PROSE, ...HUMAN_MAIL_PROSE, ...REALISTIC_HUMAN_PROSE];

describe('새 시대 열기 상투어', () => {
  it('"새로운 시대가 열리고 있습니다"와 "새 시대를 열고 있습니다"를 D-14로 짚는다', () => {
    const text = '새로운 시대가 열리고 있습니다. 이 기술은 새 시대를 열고 있습니다.';
    expect(spansOf(text, 'D-14')).toEqual(['시대가 열리', '시대를 열고']);
  });

  it('"새로운 시대의 막이 올랐습니다"와 "시대의 문이 열리고 있다"를 D-14로 짚는다', () => {
    const text = '새로운 시대의 막이 올랐습니다. 디지털 시대의 문이 열리고 있다.';
    expect(spansOf(text, 'D-14')).toEqual(['새로운 시대의 막이 올랐', '시대의 문이 열리']);
  });

  it('"새로운 시대를 맞이하고 있습니다"와 "새로운 시대가 도래했습니다"를 D-14로 짚는다', () => {
    const text = '우리는 새로운 시대를 맞이하고 있습니다. 인공지능이 여는 새로운 시대가 도래했습니다.';
    expect(spansOf(text, 'D-14')).toEqual(['시대를 맞이하고', '새로운 시대가 도래']);
  });

  it('시대를 언급만 하고 열기·도래를 선언하지 않는 문장은 짚지 않는다', () => {
    const quiet = [
      '그는 조선 시대를 연구한다. 그 시대의 문학을 좋아한다.',
      '가게 문을 열었더니 손님이 몰렸다.',
      '해가 뜨는 시대의 사진을 찍었다.',
    ];
    for (const text of quiet) {
      expect(spansOf(text, 'D-14'), text).toEqual([]);
    }
  });

  it('인용한 시대 열기 문장은 출처가 붙은 말로 보고 짚지 않는다', () => {
    expect(spansOf('"새로운 시대가 열리고 있습니다"라고 그는 말했다.', 'D-14')).toEqual([]);
  });

  it('사람 표본 전체에서 시대 열기 형태가 오탐으로 걸리지 않는다', () => {
    expect(HUMAN_ALL.flatMap((text) => spansOf(text, 'D-14').filter((span) => ERA_OPENING.test(span)))).toEqual([]);
  });

  it('처방이 시대 열기 선언을 예로 적는다', () => {
    expect(ruleCatalog('일반').find((rule) => rule.id === 'D-14')?.prescription).toContain('새로운 시대가 열리고 있습니다');
  });
});
