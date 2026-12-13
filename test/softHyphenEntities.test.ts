import { describe, expect, it } from 'vitest';
import { sanitize } from '../src/engine/hygiene';
import { analyze } from '../src/engine/pipeline';

describe('보이지 않는 형식 글자', () => {
  it('소프트 하이픈 원문 글자를 지워 끊긴 낱말을 잇고 보통 하이픈은 남긴다', () => {
    expect(sanitize('결\u00AD론적으로 서울\u00AD대학교 exam\u00ADple입니다.')).toBe('결론적으로 서울대학교 example입니다.');
    expect(sanitize('하이픈-표시는 그대로 둡니다.')).toBe('하이픈-표시는 그대로 둡니다.');
    expect(sanitize('결\u00AD\u00AD론적으로\u00AD입니다.')).toBe('결론적으로입니다.');
  });

  it('소프트 하이픈이 낱말을 끊은 문장에서 상투구를 짚고 보이는 글자도 잇는다', () => {
    const result = analyze('결\u00AD론적으로 중요합니다. 다음 문장입니다.');
    expect(result.spans.map((span) => span.ruleId)).toContain('D-1');
    expect(result.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['결론적으로 중요합니다.', '다음 문장입니다.']);
    expect(result.bodyChars).toBe('결론적으로중요합니다.다음문장입니다.'.length);
    const pasted = analyze('결\u00AD론적으로\u00AD 긍\u00AD정적인\u00AD 영향을\u00AD 만들었습니다.\n\n다음\u00AD 문장입니다.');
    expect(pasted.spans.map((span) => span.ruleId)).toContain('D-1');
    expect(pasted.spans.map((span) => span.ruleId)).toContain('AST-35');
    expect(pasted.doc.proseSentences().map((sentence) => sentence.visible)).toEqual([
      '결론적으로 긍정적인 영향을 만들었습니다.',
      '다음 문장입니다.',
    ]);
  });

  it('이름 실체참조 형식 글자를 지워 낱말을 잇는다', () => {
    for (const entity of ['&shy;', '&zwnj;', '&zwj;', '&lrm;', '&rlm;']) {
      const result = analyze(`결${entity}론적으로 중요합니다. 다음 문장입니다.`);
      expect(result.spans.map((span) => span.ruleId), entity).toContain('D-1');
      expect(result.doc.proseSentences().map((sentence) => sentence.visible), entity).toEqual([
        '결론적으로 중요합니다.',
        '다음 문장입니다.',
      ]);
    }
  });

  it('숫자 실체참조 형식 글자를 지워 낱말을 잇는다', () => {
    for (const entity of ['&#173;', '&#xAD;', '&#8203;', '&#x200D;', '&#65279;']) {
      const result = analyze(`결${entity}론적으로 중요합니다. 다음 문장입니다.`);
      expect(result.spans.map((span) => span.ruleId), entity).toContain('D-1');
      expect(result.doc.proseSentences().map((sentence) => sentence.visible), entity).toEqual([
        '결론적으로 중요합니다.',
        '다음 문장입니다.',
      ]);
    }
  });

  it('모르는 이름 실체참조와 보통 실체참조는 그대로 읽는다', () => {
    const unknown = analyze('결&foobar;론적으로 중요합니다. 다음 문장입니다.');
    expect(unknown.doc.proseSentences()[0].visible).toContain('&foobar;');
    const quoted = analyze('기준은 &quot;결론적으로 중요합니다&quot;이다. 다음 문장입니다.');
    expect(quoted.doc.proseSentences()[0].visible).toContain('결론적으로');
    expect(quoted.spans.map((span) => span.ruleId)).toContain('D-1');
  });
});
