import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Rule } from '../src/engine/types';

const encode = (text: string) => [...text].map((char) => `&#${char.codePointAt(0)};`).join('');

describe('HTML 엔터티 매칭', () => {
  it('숫자 엔터티로 쓴 한글 어휘를 검출하고 원문 범위를 돌려준다', () => {
    const encoded = encode('결론적으로');
    const text = `그는 ${encoded} 중요합니다. 두 번째 문장입니다.`;
    const span = analyze(text).spans.find((candidate) => candidate.text === '결론적으로');
    expect(span).toBeDefined();
    if (span) expect(text.slice(span.start, span.end)).toBe(encoded);
  });

  it('숫자 엔터티로 쓴 패턴 문구도 검출한다', () => {
    const text = `${encode('우리 모두 함께 노력해야 합니다.')} 두 번째 문장입니다.`;
    const spans = analyze(text).spans;
    expect(spans.some((span) => span.text.includes('우리 모두 함께 노력'))).toBe(true);
  });

  it('사용자 규칙도 해독한 글자로 찾고 원문 범위를 돌려준다', () => {
    const rule: Rule = {
      id: 'T-1',
      source: 'custom',
      name: '시험 규칙',
      prescription: {},
      skipGenres: [],
      restore: false,
      find: (text) => [...text.matchAll(/AT&T/g)].map((match) => ({ start: match.index, end: match.index + match[0].length })),
    };
    const text = '이것은 AT&amp;T 회사입니다. 다음 문장입니다.';
    const span = analyze(text, '일반', undefined, [rule]).spans.find((candidate) => candidate.ruleId === 'T-1');
    expect(span?.text).toBe('AT&T');
    if (span) expect(text.slice(span.start, span.end)).toBe('AT&amp;T');
  });

  it('엔터티 인용도 본문 인용과 같이 귀속 발언을 거른다', () => {
    const literal = analyze('그는 "결론적으로"라고 말했습니다. 그리고 "결론적으로" 중요합니다.');
    const entity = analyze('그는 &quot;결론적으로&quot;라고 말했습니다. 그리고 &quot;결론적으로&quot; 중요합니다.');
    expect(entity.spans.map((span) => span.ruleId)).toEqual(literal.spans.map((span) => span.ruleId));
    expect(entity.spans.map((span) => span.text)).toEqual(literal.spans.map((span) => span.text));
  });

  it('코드 요소 안 엔터티는 여전히 본문에서 빠진다', () => {
    const result = analyze(`<pre>${encode('결론적으로')}</pre> 본문입니다.`);
    expect(result.spans).toEqual([]);
    expect(result.doc.prose()).toBe('본문입니다.');
  });

  it('엔터티 마침표와 공백도 문장 경계로 읽는다', () => {
    expect(analyze('첫 문장입니다&#46; 둘째 문장입니다&#46; 셋째 문장입니다&#46;').doc.proseSentences().map((sentence) => sentence.visible)).toEqual([
      '첫 문장입니다.',
      '둘째 문장입니다.',
      '셋째 문장입니다.',
    ]);
    expect(analyze('첫 문장입니다.&#32;둘째 문장입니다.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual([
      '첫 문장입니다.',
      '둘째 문장입니다.',
    ]);
    expect(analyze('첫 문장입니다&#x2e; 둘째 문장입니다.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual([
      '첫 문장입니다.',
      '둘째 문장입니다.',
    ]);
  });

  it('닫히지 않은 HTML 주석은 문서 끝까지 본문에서 뺀다', () => {
    const result = analyze('본문입니다.\n\n<!-- 메모\n결론적으로 중요합니다.');
    expect(result.doc.prose()).toBe('본문입니다.');
    expect(result.spans).toEqual([]);
    expect(analyze('본문입니다.\n\n<!-- 메모 --> 둘째 문단입니다.').doc.prose()).toContain('둘째 문단입니다.');
  });
});
