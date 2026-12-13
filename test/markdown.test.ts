import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { rewritePrompt } from '../src/prompt/rewritePrompt';

const flagged = '이 기술은 긍정적인 영향을 만들었습니다.';
const fenced = '```ts\nconst note = "' + flagged + '";\n```';

describe('마크다운 본문 경계', () => {
  it('코드 블록 안의 표현을 지적으로 세지 않는다', () => {
    expect(analyze(flagged).spans.map((span) => span.ruleId)).toContain('AST-35');
    expect(analyze(fenced).spans).toEqual([]);
  });

  it('인라인 코드와 HTML 주석 안의 말을 지적으로 세지 않는다', () => {
    expect(analyze('`' + flagged + '`').spans).toEqual([]);
    expect(analyze('<!-- ' + flagged + ' -->\n\n안내입니다.').spans).toEqual([]);
  });

  it('코드 블록 문장은 같은 종결어미 연속 지표에서 뺀다', () => {
    const prose = '첫 문단입니다.\n\n둘째 문단입니다.';
    const code = '```\n처리되었습니다.\n검토되었습니다.\n확인되었습니다.\n살펴보았습니다.\n```';
    const repeated = '처리되었습니다.\n\n검토되었습니다.\n\n확인되었습니다.\n\n살펴보았습니다.';
    expect(analyze(prose).warnings.map((warning) => warning.id)).not.toContain('M-SAME-ENDING');
    expect(analyze(prose + '\n\n' + code).warnings.map((warning) => warning.id)).not.toContain('M-SAME-ENDING');
    expect(analyze(repeated).warnings.find((warning) => warning.id === 'M-SAME-ENDING')?.value).toBe(4);
  });

  it('굵게·기울임 표시가 있어도 문장 끝을 알아본다', () => {
    const result = analyze('**중요합니다.**\n\n**핵심입니다.**\n\n**필요합니다.**\n\n**충분합니다.**');
    const warning = result.warnings.find((item) => item.id === 'M-SAME-ENDING');
    expect(warning?.value).toBe(4);
    expect(analyze('**중요합니다.**\n\n**핵심입니다.**\n\n**필요합니다.**').doc.sentences()[0].visible).toBe('중요합니다.');
  });

  it('링크 주소와 그림 주소는 본문 글자로 세지 않는다', () => {
    const result = analyze('자세한 내용은 [공식 문서](https://example.com/docs/important-guide)를 참고하십시오.');
    expect(result.doc.sentences()[0].visible).toBe('자세한 내용은 공식 문서를 참고하십시오.');
    expect(result.bodyChars).toBe('자세한 내용은 공식 문서를 참고하십시오.'.replace(/\s/g, '').length);
    expect(analyze('![그림](https://example.com/important.png)').doc.prose()).toBe('');
  });

  it('빈 줄 뒤 네 칸 들여 쓴 코드 블록도 본문에서 뺀다', () => {
    const indented = '안내입니다.\n\n    ' + flagged + '\n    두 번째 코드 줄입니다.\n\n끝 문장입니다.';
    const result = analyze(indented);
    expect(result.spans).toEqual([]);
    expect(result.doc.prose()).not.toContain('긍정적인 영향');
    expect(result.doc.prose()).toContain('끝 문장입니다.');
  });

  it('인용 안 코드 블록·들여 쓴 코드·표를 본문에서 뺀다', () => {
    const quotedFence = '> 안내입니다.\n>\n> ```ts\n> const note = "' + flagged + '";\n> ```';
    expect(analyze(quotedFence).spans).toEqual([]);
    expect(analyze(quotedFence).doc.prose()).toBe('안내입니다.');
    const quotedCode = '> 안내입니다.\n>\n>     ' + flagged + '\n>     둘째 코드 줄입니다.\n>\n> 끝 문장입니다.';
    expect(analyze(quotedCode).spans).toEqual([]);
    expect(analyze(quotedCode).doc.prose()).toBe('안내입니다.\n끝 문장입니다.');
    const quotedTable = '> | 항목 | 값 |\n> | --- | --- |\n> | 코드 | 10 |\n\n본문입니다.';
    expect(analyze(quotedTable).doc.prose()).toBe('본문입니다.');
  });

  it('인용을 겹쳐도 코드 블록을 본문에서 뺀다', () => {
    const nested = '> > ```\n> > ' + flagged + '\n> > ```\n>\n> 본문입니다.';
    expect(analyze(nested).spans).toEqual([]);
    expect(analyze(nested).doc.prose()).toBe('본문입니다.');
  });

  it('인용 안 일반 문장과 목록 항목은 그대로 지적으로 센다', () => {
    expect(analyze('> ' + flagged).spans.map((span) => span.ruleId)).toContain('AST-35');
    expect(analyze('> - 첫 항목입니다.').doc.prose()).toBe('첫 항목입니다.');
  });

  it('빈 줄 여러 개를 낀 들여 쓴 코드는 한 덩어리로 뺀다', () => {
    const gapped = '본문입니다.\n\n    첫 코드 줄입니다.\n\n\n    ' + flagged;
    expect(analyze(gapped).spans).toEqual([]);
    expect(analyze(gapped).doc.prose()).toBe('본문입니다.');
  });

  it('목록 항목 안에 들여 쓴 코드 블록도 본문에서 뺀다', () => {
    const bullet = '- 단계입니다.\n\n    ```ts\n    const note = "' + flagged + '";\n    ```\n\n끝 문장입니다.';
    expect(analyze(bullet).spans).toEqual([]);
    expect(analyze(bullet).doc.prose()).toBe('단계입니다.\n끝 문장입니다.');
    const numbered = '1) 값을 확인합니다.\n\n    ```\n    ' + flagged + '\n    ```';
    expect(analyze(numbered).spans).toEqual([]);
    expect(analyze(numbered).doc.prose()).toBe('값을 확인합니다.');
  });

  it('목록 항목 안 코드와 이어지는 문단을 항목 내용 열로 가른다', () => {
    const itemCode = '- 단계입니다.\n\n      ' + flagged;
    expect(analyze(itemCode).spans).toEqual([]);
    const wrapped = '- 단계입니다.\n\n    이어지는 문장입니다.';
    expect(analyze(wrapped).spans).toEqual([]);
    expect(analyze(wrapped).doc.prose()).toBe('단계입니다.\n이어지는 문장입니다.');
  });

  it('들여 쓴 목록 항목과 이어지는 문단 줄은 본문 그대로 둔다', () => {
    const nested = '- 첫 항목입니다.\n    - 하위 항목입니다.';
    expect(analyze(nested).doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['첫 항목입니다.', '하위 항목입니다.']);
    const wrapped = '첫 문장입니다.\n    이어지는 문장입니다.';
    expect(analyze(wrapped).doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['첫 문장입니다.', '이어지는 문장입니다.']);
  });

  it('백틱 두 개로 감싼 인라인 코드도 통째로 본문에서 뺀다', () => {
    expect(analyze('``' + flagged + ' ` 안쪽``').spans).toEqual([]);
    expect(analyze('``' + flagged + ' ` 안쪽``').doc.prose()).toBe('');
    expect(analyze('앞 `코드` 뒤').doc.prose()).toBe('앞 뒤');
  });

  it('짝이 없는 백틱은 본문을 지우지 않는다', () => {
    const result = analyze('설명 ` 하나만 있습니다.');
    expect(result.doc.prose()).toBe('설명 ` 하나만 있습니다.');
    expect(analyze('첫 ` 문장입니다.\n\n둘째 ` 문장입니다.').doc.prose()).toBe('첫 ` 문장입니다.\n둘째 ` 문장입니다.');
  });

  it('탭으로 들여 쓴 코드 블록도 본문에서 뺀다', () => {
    const tabbed = '안내입니다.\n\n\t' + flagged + '\n\t둘째 코드 줄입니다.';
    expect(analyze(tabbed).spans).toEqual([]);
    expect(analyze(tabbed).doc.prose()).toBe('안내입니다.');
  });

  it('점수 분모는 코드·표·링크 주소를 뺀 본문 글자 수다', () => {
    const prose = flagged;
    const code = '```ts\n' + 'const note = "긍정적인 영향";\n'.repeat(20) + '```';
    const plain = analyze(prose);
    const withCode = analyze(prose + '\n\n' + code);
    expect(withCode.bodyChars).toBe(plain.bodyChars);
    expect(withCode.score).toEqual(plain.score);
    expect(plain.bodyChars).toBe(prose.replace(/\s/g, '').length);
  });

  it('마크다운이 없는 글은 공백을 뺀 글자 수가 그대로 분모다', () => {
    const text = '첫 문장입니다.\n\n둘째 문장입니다.';
    expect(analyze(text).bodyChars).toBe(text.replace(/\s/g, '').length);
  });

  it('번호 목록 표시는 문장으로 세지 않고 본문 글자에도 넣지 않는다', () => {
    const text = '1. 기획 단계에서는 목표를 분명히 합니다.\n2. 실행 단계에서는 역할을 나눕니다.';
    const result = analyze(text);
    const visible = result.doc.proseSentences().map((sentence) => sentence.visible);
    expect(visible).toEqual(['기획 단계에서는 목표를 분명히 합니다.', '실행 단계에서는 역할을 나눕니다.']);
    expect(result.bodyChars).toBe(visible.join('').replace(/\s/g, '').length);
  });

  it('번호 목록이 끊던 같은 종결어미 연속을 목록 너머로 이어서 센다', () => {
    const text = [
      '도입 문장입니다.',
      '',
      '1. 기획 단계에서는 목표를 분명히 합니다.',
      '2. 실행 단계에서는 역할을 나눕니다.',
      '3. 점검 단계에서는 결과를 비교합니다.',
      '4. 개선 단계에서는 방향을 정합니다.',
      '',
      '마무리 문장입니다.',
    ].join('\n');
    expect(analyze(text).warnings.map((warning) => warning.id)).toContain('M-SAME-ENDING');
  });

  it('네 자리 연도로 시작하는 줄은 번호 목록 표시가 아니라 문장으로 남긴다', () => {
    expect(analyze('2023. 올해를 돌아봅니다.\n2024. 새해를 맞습니다.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual([
      '2023.',
      '올해를 돌아봅니다.',
      '2024.',
      '새해를 맞습니다.',
    ]);
  });

  it('줄바꿈 태그는 지우지 않고 띄어 쓰기로 읽는다', () => {
    expect(analyze('첫 문장입니다.<br>둘째 문장입니다.').doc.prose()).toBe('첫 문장입니다.\n둘째 문장입니다.');
    expect(analyze('첫 문장입니다.<br />둘째 문장입니다.').doc.prose()).toBe('첫 문장입니다.\n둘째 문장입니다.');
    expect(analyze('첫 줄입니다.<br>둘째 줄입니다').doc.proseSentences()[1].visible).toBe('둘째 줄입니다');
  });

  it('문장 끝에 붙은 HTML 태그도 문장 경계로 읽는다', () => {
    const br = analyze('첫 문장입니다.<br>둘째 문장입니다.<br>셋째 문장입니다.');
    expect(br.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['첫 문장입니다.', '둘째 문장입니다.', '셋째 문장입니다.']);
    expect(br.bodyChars).toBe('첫문장입니다.둘째문장입니다.셋째문장입니다.'.length);
    const blocks = analyze('첫 문장입니다.</p><p>둘째 문장입니다.');
    expect(blocks.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['첫 문장입니다.', '둘째 문장입니다.']);
    const comment = analyze('첫 문장입니다.<!-- 메모 -->둘째 문장입니다.');
    expect(comment.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['첫 문장입니다.', '둘째 문장입니다.']);
    expect(analyze('값은 3.<4보다 큽니다. 다음입니다.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual([
      '값은 3.<4보다 큽니다.',
      '다음입니다.',
    ]);
  });

  it('여러 줄에 걸친 HTML 태그와 속성 안 꺾쇠를 본문에서 뺀다', () => {
    expect(analyze('<a\n href="x">링크</a>입니다.').doc.prose()).toBe('링크입니다.');
    expect(analyze('<span title="a>b">본문</span>입니다.').doc.prose()).toBe('본문입니다.');
  });

  it('HTML 엔터티는 화면에 보이는 글자로 읽는다', () => {
    const spaced = analyze('가&nbsp;나 &amp; 다');
    expect(spaced.doc.prose()).toBe('가 나 & 다');
    expect(spaced.bodyChars).toBe(4);
    expect(analyze('&#39;인용&#39;입니다. 다음입니다.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual([
      "'인용'입니다.",
      '다음입니다.',
    ]);
    expect(analyze('A&mdash;B &#x1F600;').doc.prose()).toBe('A\u2014B \u{1F600}');
    expect(analyze('&unknown; 그대로').doc.prose()).toBe('&unknown; 그대로');
  });

  it('엔터티로 적은 꺾쇠는 태그로 보지 않고 글자로 센다', () => {
    expect(analyze('&lt;pre&gt;본문입니다.').doc.prose()).toBe('<pre>본문입니다.');
    expect(analyze('&lt;pre&gt;본문입니다.').bodyChars).toBe('<pre>본문입니다.'.length);
  });

  it('template과 textarea 안 글자는 본문으로 세지 않는다', () => {
    const templated = analyze('<template>' + flagged + '</template> 본문입니다.');
    expect(templated.doc.prose()).toBe('본문입니다.');
    expect(templated.spans).toEqual([]);
    expect(analyze('<textarea rows="3">' + flagged + '</textarea> 본문입니다.').doc.prose()).toBe('본문입니다.');
    expect(analyze('<textarea rows="3">' + flagged).doc.prose()).toBe('');
    const after = analyze('<template>숨은 글자입니다.</template>\n\n' + flagged);
    expect(after.spans.map((span) => span.ruleId)).toContain('AST-35');
    expect(after.bodyChars).toBe(flagged.replace(/\s/g, '').length);
    expect(analyze('<template><template>숨은 글자입니다.</template></template> 본문입니다.').doc.prose()).toBe('본문입니다.');
  });

  it('== 강조 표지는 벗기고 안 글자는 본문으로 읽는다', () => {
    const result = analyze('==' + flagged + '==');
    expect(result.doc.proseSentences().map((sentence) => sentence.visible)).toEqual([flagged]);
    expect(result.bodyChars).toBe(flagged.replace(/\s/g, '').length);
    expect(result.spans.map((span) => span.ruleId)).toContain('AST-35');
  });

  it('닫는 태그가 없는 코드 요소는 문서 끝까지 본문에서 뺀다', () => {
    const unclosed = '<pre>\n' + flagged + '\n\n본문입니다.';
    const result = analyze(unclosed);
    expect(result.spans).toEqual([]);
    expect(result.doc.prose()).toBe('');
    expect(result.bodyChars).toBe(0);
  });

  it('각주 참조와 각주 정의는 본문 글자에 넣지 않는다', () => {
    const text = '첫 문장입니다.[^1] 둘째 문장입니다.\n\n[^1]: 각주 설명입니다.';
    const result = analyze(text);
    expect(result.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['첫 문장입니다.', '둘째 문장입니다.']);
    expect(result.bodyChars).toBe('첫문장입니다.둘째문장입니다.'.length);
  });

  it('각주 참조가 붙은 문장도 같은 종결어미 연속을 이어서 센다', () => {
    const text = '첫 단계입니다.[^1] 둘째 단계입니다.[^2] 셋째 단계입니다.[^3] 넷째 단계입니다.[^4]';
    expect(analyze(text).warnings.map((warning) => warning.id)).toContain('M-SAME-ENDING');
  });

  it('작업 목록 체크 표시와 참조 정의 제목 줄은 본문에서 뺀다', () => {
    const tasks = '- [ ] 할 일입니다.\n- [x] 완료했습니다. 결론적으로 중요합니다.\n- [X] 대문자 항목입니다.';
    expect(analyze(tasks).doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['할 일입니다.', '완료했습니다.', '결론적으로 중요합니다.', '대문자 항목입니다.']);
    expect(analyze(tasks).bodyChars).toBe(33);
    const reference = '본문입니다 [링크][id]입니다.\n\n[id]: https://example.com\n  "결론적으로 중요합니다"';
    expect(analyze(reference).doc.prose()).toBe('본문입니다 링크입니다.');
    expect(analyze(reference).spans).toEqual([]);
    const quotedProse = '본문입니다.\n\n"결론적으로 중요합니다"';
    expect(analyze(quotedProse).spans.map((span) => span.ruleId)).toContain('D-1');
  });

  it('괄호가 든 링크 주소와 제목까지 본문에서 뺀다', () => {
    const withTitle = '본문입니다. [링크입니다](https://example.com/a(b) "제목") 다음 문장입니다.';
    expect(analyze(withTitle).doc.prose()).toBe('본문입니다.\n링크입니다 다음 문장입니다.');
    expect(analyze(withTitle).bodyChars).toBe('본문입니다.링크입니다다음문장입니다.'.length);
    const bareParen = '본문입니다. [링크입니다](https://example.com/a(b)c) 다음입니다.';
    expect(analyze(bareParen).doc.prose()).toBe('본문입니다.\n링크입니다 다음입니다.');
    const parenTitle = '본문입니다. [링크입니다](https://example.com/a (제목)) 다음입니다.';
    expect(analyze(parenTitle).doc.prose()).toBe('본문입니다.\n링크입니다 다음입니다.');
    const image = '본문입니다. ![대체](https://example.com/a(b).png) 다음입니다.';
    expect(analyze(image).doc.prose()).toBe('본문입니다.\n다음입니다.');
  });

  it('숨은 구간 안의 마침표는 문장을 나누지 않는다', () => {
    const code = analyze('이 값은 `값은 입니다. 다음 값` 입니다. 다음 문장입니다.');
    expect(code.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['이 값은 입니다.', '다음 문장입니다.']);
    const attr = analyze('자세한 내용은 <a href="https://example.com" title="제목입니다. 다음">공식 문서</a>를 참고하십시오. 다음 문장입니다.');
    expect(attr.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['자세한 내용은 공식 문서를 참고하십시오.', '다음 문장입니다.']);
  });

  it('속성값 마침표에 문장이 갈리지 않아 같은 종결어미 연속을 센다', () => {
    const result = analyze('첫째입니다. 둘째는 <a title="안내입니다. 다음">셋째</a>입니다. 넷째입니다. 다섯째입니다.');
    expect(result.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['첫째입니다.', '둘째는 셋째입니다.', '넷째입니다.', '다섯째입니다.']);
    expect(result.warnings.find((warning) => warning.id === 'M-SAME-ENDING')?.value).toBe(4);
  });

  it('주소 끝 구두점은 주소가 아니라 문장 끝으로 읽는다', () => {
    const result = analyze('자세한 내용은 https://example.com/guide. 다음 문장입니다.');
    expect(result.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['자세한 내용은 .', '다음 문장입니다.']);
    expect(result.bodyChars).toBe('자세한내용은.다음문장입니다.'.length);
  });

  it('맨 주소에 붙은 한글 조사는 본문으로 남기고 주소 뒤 한글 경로는 주소로 둔다', () => {
    const particle = analyze('자세한 내용은 https://example.com/guide를 참고하십시오. 본문입니다.');
    expect(particle.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['자세한 내용은 를 참고하십시오.', '본문입니다.']);
    expect(particle.bodyChars).toBe('자세한내용은를참고하십시오.본문입니다.'.length);
    const locative = analyze('자세한 내용은 https://example.com에서 확인하십시오. 본문입니다.');
    expect(locative.doc.proseSentences()[0].visible).toBe('자세한 내용은 에서 확인하십시오.');
    const koreanPath = analyze('자세한 내용은 https://example.com/안내를 참고하십시오. 본문입니다.');
    expect(koreanPath.doc.proseSentences()[0].visible).toBe('자세한 내용은 참고하십시오.');
  });

  it('맨 이메일 주소는 본문에서 빼고 뒤 조사는 본문으로 두며 도메인 없는 표시는 글자로 둔다', () => {
    const particle = analyze('문의는 hong@example.com으로 주십시오. 본문입니다.');
    expect(particle.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['문의는 으로 주십시오.', '본문입니다.']);
    expect(particle.bodyChars).toBe('문의는으로주십시오.본문입니다.'.length);
    const endWithPeriod = analyze('문의는 hong@example.com. 다음 문장입니다.');
    expect(endWithPeriod.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['문의는 .', '다음 문장입니다.']);
    const mailto = analyze('문의는 mailto:hong@example.com으로 주십시오. 본문입니다.');
    expect(mailto.doc.proseSentences()[0].visible).toBe('문의는 으로 주십시오.');
    expect(analyze('홍.example 표시는 hong@example만으로는 주소가 아닙니다.').doc.prose()).toContain('hong@example만으로는');
    expect(analyze('결론적으로 hong@example.com으로 문의하십시오.').spans.map((span) => span.ruleId)).toContain('D-1');
  });

  it('ATX 제목 끝 닫는 표지는 본문에서 빼고 붙은 #는 글자로 둔다', () => {
    const result = analyze('## 제목입니다 ##\n\n본문 문장입니다.');
    expect(result.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['제목입니다', '본문 문장입니다.']);
    expect(result.bodyChars).toBe('제목입니다본문문장입니다.'.length);
    expect(analyze('## 제목#\n\n본문 문장입니다.').doc.proseSentences()[0].visible).toBe('제목#');
    const levels = analyze('# 첫 제목 #\n\n###### 마지막 제목 ######\n\n본문 문장입니다.');
    expect(levels.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['첫 제목', '마지막 제목', '본문 문장입니다.']);
    const prose = analyze('본문입니다 #\n\n다음 문장입니다.');
    expect(prose.doc.proseSentences()[0].visible).toBe('본문입니다 #');
  });

  it('양쪽 파이프가 없는 표도 머리말·구분선·행까지 본문에서 뺀다', () => {
    const bare = '이름 | 값\n--- | ---\n결론적으로 중요합니다 | 3\n\n본문 문장입니다.';
    const result = analyze(bare);
    expect(result.spans).toEqual([]);
    expect(result.doc.prose()).toBe('본문 문장입니다.');
    expect(result.bodyChars).toBe('본문문장입니다.'.length);
    const shortDashes = '이름 | 값\n- | -\n결론적으로 중요합니다 | 3\n\n본문입니다.';
    expect(analyze(shortDashes).doc.prose()).toBe('본문입니다.');
    const escapedPipe = '이름 \\| 별칭 | 값\n--- | ---\n결론적으로 중요합니다 | 3\n\n본문입니다.';
    expect(analyze(escapedPipe).doc.prose()).toBe('본문입니다.');
    const continued = '이름 | 값\n--- | ---\n1 | 2\n이어지는 문장입니다.\n\n본문입니다.';
    expect(analyze(continued).doc.prose()).toBe('이어지는 문장입니다.\n본문입니다.');
  });

  it('인용 안 양쪽 파이프가 없는 표도 본문에서 뺀다', () => {
    const quotedTable = '> 이름 | 값\n> --- | ---\n> 결론적으로 중요합니다 | 3\n\n본문입니다.';
    expect(analyze(quotedTable).doc.prose()).toBe('본문입니다.');
    expect(analyze(quotedTable).spans).toEqual([]);
  });

  it('구분선이 한 칸이면 파이프가 든 제목 줄을 표로 보지 않는다', () => {
    const text = '제목 | 부제입니다\n---\n\n본문입니다. 다음입니다.';
    expect(analyze(text).doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['제목 | 부제입니다', '본문입니다.', '다음입니다.']);
  });

  it('표 행과 머리말은 본문에서 뺀다', () => {
    const table = '| 항목 | 값 |\n| --- | --- |\n| 코드 | 10 |';
    expect(analyze(table).doc.prose()).toBe('');
    const front = '---\ntitle: 초안\n---\n\n본문입니다.';
    expect(analyze(front).doc.prose()).toBe('본문입니다.');
  });

  it('코드 줄만 있는 문단을 한 문장 문단 지표에서 뺀다', () => {
    const prose = '첫 문단은 두 문장입니다. 이어지는 문장입니다.\n\n둘째 문단은 두 문장입니다. 마지막 문장입니다.';
    const code = '```\nconst a = 1;\n```\n\n```\nconst b = 2;\n```\n\n```\nconst c = 3;\n```\n\n```\nconst d = 4;\n```';
    expect(analyze(code).warnings.map((warning) => warning.id)).not.toContain('M-SHORT-PARAGRAPHS');
    expect(analyze(prose).warnings.map((warning) => warning.id)).not.toContain('M-SHORT-PARAGRAPHS');
  });

  it('HTML 코드 요소 안 코드는 본문에서 빼고 지적으로도 세지 않는다', () => {
    const html = '안내입니다.\n\n<pre>\n' + flagged + '\nconst b = 2;\n</pre>\n\n끝 문장입니다.';
    const result = analyze(html);
    expect(result.spans).toEqual([]);
    expect(result.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['안내입니다.', '끝 문장입니다.']);
  });

  it('인라인 code 요소 안 코드는 본문 글자 수에서 뺀다', () => {
    const result = analyze('앞 <code>const a = 1;</code> 뒤');
    expect(result.doc.prose()).toBe('앞 뒤');
    expect(result.bodyChars).toBe(2);
  });

  it('script·style 요소 내용은 문장 지표에서 뺀다', () => {
    const html = '본문입니다.\n\n<script>\nconsole.log("x");\n</script>\n<style>\n.a { color: red; }\n</style>\n\n끝 문장입니다.';
    expect(analyze(html).doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['본문입니다.', '끝 문장입니다.']);
  });

  it('화면에 보이는 문장 목록에는 코드 줄도 남는다', () => {
    const result = analyze(fenced);
    expect(result.doc.sentences().map((sentence) => sentence.text)).toContain('const note = "' + flagged + '";');
    expect(result.doc.proseSentences()).toEqual([]);
  });

  it('마크다운이 든 글에만 코드·표 보존 규칙을 프롬프트에 넣는다', () => {
    expect(rewritePrompt(analyze('## 정리\n\n본문입니다.'))).toContain('코드 블록·표·링크 주소·HTML 태그는 손대지 않고 그대로 둔다.');
    expect(rewritePrompt(analyze('본문입니다.'))).not.toContain('코드 블록·표·링크 주소');
  });

  it('수식은 본문으로 세지 않고 지적도 하지 않는다', () => {
    const display = analyze('$$\n' + flagged + '\n$$\n\n본문입니다.');
    expect(display.spans).toEqual([]);
    expect(display.doc.prose()).toBe('본문입니다.');
    expect(display.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['본문입니다.']);
    expect(analyze('에너지 $$E = mc^2 ' + flagged + '$$ 입니다. 본문입니다.').spans).toEqual([]);
    expect(analyze('에너지 $$E = mc^2$$ 입니다. 본문입니다.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['에너지 입니다.', '본문입니다.']);
    expect(analyze('에너지 \\(' + flagged + '\\) 입니다. 본문입니다.').doc.prose()).toBe('에너지 입니다.\n본문입니다.');
    expect(analyze('에너지 \\[' + flagged + '\\] 입니다. 본문입니다.').spans).toEqual([]);
    const environment = analyze('\\begin{equation}\n' + flagged + '\n\\end{equation}\n\n본문입니다.');
    expect(environment.spans).toEqual([]);
    expect(environment.doc.prose()).toBe('본문입니다.');
    expect(analyze('\\begin{align*}a &= 1.5 \\\\ b &= 2\\end{align*} 본문입니다.').doc.prose().replace(/\s+/g, ' ').trim()).toBe('본문입니다.');
    expect(analyze('수식은 $$x = 1.5$$ 입니다. 본문입니다.').doc.proseSentences()).toHaveLength(2);
  });

  it('닫히지 않은 수식과 달러 가격은 본문으로 둔다', () => {
    expect(analyze('$$E = mc^2 입니다. 본문입니다.').doc.prose()).toContain('E = mc^2 입니다.');
    expect(analyze('$$E = mc^2 입니다.\n\n\\[x = 1\\] 뒤 본문입니다.').doc.prose()).toContain('E = mc^2 입니다.');
    expect(analyze('가격은 $5 입니다. 본문입니다.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['가격은 $5 입니다.', '본문입니다.']);
    expect(analyze('\\begin{itemize}\\item 결론적으로 중요합니다\\end{itemize} 본문입니다.').doc.prose()).toContain('결론적으로 중요합니다');
    expect(analyze('\\$$E = mc^2$$ 입니다. 본문입니다.').doc.prose()).toContain('E = mc^2');
  });

  it('www 주소는 본문으로 세지 않고 뒤 조사는 본문으로 둔다', () => {
    const attached = analyze('www.example.com/guide를 참고하십시오. 본문입니다.');
    expect(attached.doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['를 참고하십시오.', '본문입니다.']);
    expect(attached.bodyChars).toBe(14);
    expect(analyze('자세한 내용은 www.example.com에서 확인하십시오.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['자세한 내용은 에서 확인하십시오.']);
    const ended = analyze('주소입니다 www.example.com. 다음 문장입니다.');
    expect(ended.doc.proseSentences()).toHaveLength(2);
    expect(ended.doc.prose()).not.toContain('example.com');
    expect(analyze('WWW.EXAMPLE.COM/GUIDE를 참고하십시오.').doc.prose()).toBe('를 참고하십시오.');
    expect(analyze('www.example.com/guide를 참고하십시오.').spans).toEqual([]);
  });

  it('도메인 모양이 아닌 www 낱말은 본문으로 둔다', () => {
    expect(analyze('www.example 입니다. 본문입니다.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['www.example 입니다.', '본문입니다.']);
    expect(analyze('awww.example.com 입니다. 본문입니다.').doc.prose()).toContain('awww.example.com');
  });

  it('코드와 표만 있는 글은 본문 글자 수가 0이라 점수가 0점이다', () => {
    const result = analyze('```\n' + 'const value = 1;\n'.repeat(30) + '```');
    expect(result.bodyChars).toBe(0);
    expect(result.score.per100).toBe(0);
  });
});
