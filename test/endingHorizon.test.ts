import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_ANCHORED_PROSE } from './abstractAssertionCorpus';
import { LATEST_HUMAN_PROSE } from './latestAiProse';
import {
  HUMAN_BLOG_PROSE,
  HUMAN_MAIL_PROSE,
  HUMAN_PARAGRAPH_PROSE,
  HUMAN_PROSE,
  HUMAN_REPORTED_PROSE,
} from './qualityCorpus';

const hasHorizon = (text: string): boolean => analyze(text).spans.some((span) => span.ruleId === 'D-11');

describe('결말 시간어를 문장 위치로 판정', () => {
  it('마지막 문장이 길어 글자 비율이 낮아도 결말 시간어를 짚는다', () => {
    const text =
      '짧은 문장이다. 이것도 짧다. 여전히 짧다. 향후에는 시장이 커지고 많은 기업이 새로운 기회를 잡기 위해 다양한 전략을 세우고 인재를 확보하며 규제 변화에도 대응할 것이다. 앞으로도 대비를 이어갈 것이다.';
    expect(hasHorizon(text)).toBe(true);
  });

  it('세 문장 글의 마지막 문장도 결말로 본다', () => {
    expect(hasHorizon('짧다. 짧다. 향후에는 규제가 완화될 전망이다. 앞으로도 준비를 이어갈 것이다.')).toBe(true);
  });

  it('긴 첫 문장 뒤의 시간어는 글자 위치로 결말부라 짚는다', () => {
    const text =
      '이 문장은 첫 문장인데 앞선 설명을 길게 늘어놓느라 글자 수가 아주 많아졌고 독자가 읽기에도 부담이 큰 문장이고 읽는 사람도 지칠 수밖에 없는 긴 문장이다. 향후 시장이 커질 것이다. 앞으로도 흐름을 지켜볼 계획이다.';
    expect(hasHorizon(text)).toBe(true);
  });

  it('글 앞쪽의 같은 시간어는 결말로 보지 않는다', () => {
    const text = '첫 문장은 충분히 길게 적는다. 향후 시장이 커질 것이다. 세 번째 문장도 충분히 길게 적는다. 네 번째 문장도 충분히 길게 적는다.';
    expect(hasHorizon(text)).toBe(false);
  });

  it('사람 글 표본에는 결말 시간어 지적이 없다', () => {
    const texts = [
      ...HUMAN_PROSE,
      ...HUMAN_BLOG_PROSE,
      ...HUMAN_MAIL_PROSE,
      ...HUMAN_PARAGRAPH_PROSE,
      ...HUMAN_REPORTED_PROSE,
      ...HUMAN_ANCHORED_PROSE,
      ...LATEST_HUMAN_PROSE,
    ];
    expect(texts.filter(hasHorizon)).toEqual([]);
  });
});
