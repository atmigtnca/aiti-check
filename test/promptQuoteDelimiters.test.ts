import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { fixItemsFrom } from '../src/prompt/promptBuilder';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { hitDigest } from '../src/prompt/hitDigest';

const QUOTED_SENTENCES = [
  '그는 "회의실"에서 혁신적인 솔루션을 활용할 수 있습니다.',
  '"혁신적인 솔루션"이라고 부르며 그는 결론적으로 도입을 권했습니다.',
  '그는 "회의실"에서 결론적으로 도입을 권했고 혁신적인 솔루션을 활용할 수 있다고 말했습니다.',
  '현대 사회에서 "중요한 역할"을 한다는 혁신적인 솔루션을 활용할 수 있습니다.',
];

describe('큰따옴표가 든 문장의 프롬프트 인용 구분', () => {
  it('고칠 곳 항목의 문장과 표현에 남은 큰따옴표가 없다', () => {
    for (const text of QUOTED_SENTENCES) {
      const items = fixItemsFrom(analyze(text));
      expect(items.length).toBeGreaterThan(0);
      for (const item of items) {
        expect(item.sentenceText).not.toContain('"');
        expect(item.expression).not.toContain('"');
      }
    }
  });

  it('문장 안 인용은 작은따옴표로 남겨 구분과 겹치지 않는다', () => {
    const items = fixItemsFrom(analyze(QUOTED_SENTENCES[0]));
    expect(items[0].sentenceText).toBe("그는 '회의실'에서 혁신적인 솔루션을 활용할 수 있습니다.");
  });

  it('고쳐 쓰기 프롬프트의 항목 줄은 문장 전체를 큰따옴표 하나로 감싼다', () => {
    const prompt = rewritePrompt(analyze(QUOTED_SENTENCES[0]));
    expect(prompt).toContain(`1. 문장 1 — "그는 '회의실'에서 혁신적인 솔루션을 활용할 수 있습니다."`);
  });

  it('걸린 항목 복사본도 같은 문장 인용 구분을 쓴다', () => {
    const digest = hitDigest(analyze(QUOTED_SENTENCES[0]));
    expect(digest).toContain(`문장 1 — "그는 '회의실'에서 혁신적인 솔루션을 활용할 수 있습니다."`);
  });

  it('큰따옴표가 없는 문장은 그대로 두고 꺾쇠 인용도 건드리지 않는다', () => {
    const plain = fixItemsFrom(analyze('혁신적인 솔루션을 활용할 수 있습니다.'));
    expect(plain[0].sentenceText).toBe('혁신적인 솔루션을 활용할 수 있습니다.');
    const bracketed = fixItemsFrom(analyze('그는 “회의실”에서 혁신적인 솔루션을 활용할 수 있습니다.'));
    expect(bracketed[0].sentenceText).toBe('그는 “회의실”에서 혁신적인 솔루션을 활용할 수 있습니다.');
  });
});
