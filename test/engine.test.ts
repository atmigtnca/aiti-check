import { describe, expect, it } from 'vitest';
import { buildDocument } from '../src/engine/document';
import { sanitize } from '../src/engine/hygiene';
import { analyze } from '../src/engine/pipeline';

describe('텍스트 위생', () => {
  it('NFD를 NFC로, 보이지 않는 문자 제거, 특수 공백과 CRLF 정리', () => {
    const nfd = '한글'.normalize('NFD');
    expect(sanitize(`\uFEFF${nfd}\u200B\u202E\u{E0041}a\u00A0b\r\nc`)).toBe('한글a b\nc');
  });

  it('밑줄 강조 표시를 걷어 내 마침표 뒤에서 문장이 갈리게 한다', () => {
    expect(sanitize('_첫째입니다._ 둘째 문장입니다.')).toBe('첫째입니다. 둘째 문장입니다.');
    expect(analyze('_첫째입니다._ 둘째 문장입니다.').doc.proseSentences().map((sentence) => sentence.visible)).toEqual([
      '첫째입니다.',
      '둘째 문장입니다.',
    ]);
  });

  it('낱말 안의 밑줄은 강조로 보지 않고 그대로 둔다', () => {
    expect(sanitize('파일 이름은 my_file_name이고 _강조_ 입니다.')).toBe('파일 이름은 my_file_name이고 강조 입니다.');
    expect(sanitize('가_나_다')).toBe('가_나_다');
  });
});

describe('문서 구조', () => {
  it('빈 줄로 문단, 마침표·물음표·느낌표·줄바꿈으로 문장을 나눈다', () => {
    const doc = buildDocument('첫 문장이다. 둘째인가? 셋째다!\n넷째\n\n다섯째 문장.');
    expect(doc.paragraphs).toHaveLength(2);
    expect(doc.sentences().map((s) => s.text)).toEqual(['첫 문장이다.', '둘째인가?', '셋째다!', '넷째', '다섯째 문장.']);
    expect(doc.sentences().map((s) => s.index)).toEqual([1, 2, 3, 4, 5]);
  });

  it('문장 위치는 이분 탐색으로 찾고, 문장 사이 빈 곳은 비어 있다', () => {
    const doc = buildDocument('첫 문장이다. 둘째다.\n\n셋째다.');
    const [first, second, third] = doc.sentences();
    expect(doc.sentenceAt(0)?.index).toBe(1);
    expect(doc.sentenceAt(first.end)?.index).toBeUndefined();
    expect(doc.sentenceAt(second.start)?.index).toBe(2);
    expect(doc.sentenceAt(third.start)?.index).toBe(3);
    expect(doc.sentenceAt(doc.text.length)).toBeUndefined();
    expect(doc.sentenceAt(doc.text.length - 1)?.index).toBe(3);
  });

  it('문장이 많은 글에서도 마지막 문장을 찾는다', () => {
    const doc = buildDocument(Array.from({ length: 2_000 }, (_, i) => `문장 ${i}다.`).join(' '));
    expect(doc.sentences()).toHaveLength(2_000);
    expect(doc.sentenceAt(doc.text.length - 2)?.index).toBe(2_000);
  });

  it('걸린 구간이 문장에 붙고 문서·문단이 건수와 가중치를 합산한다', () => {
    const r = analyze('좋은 날이다. 결론적으로 이 방법이 낫다.\n\nAI에 의해 생성됐고 도구에 의해 만든 결과도 늘었다.');
    const [s1, s2] = r.doc.sentences();
    expect(s1.count()).toBe(0);
    expect(s2.spans().map((s) => s.ruleId)).toContain('D-1');
    expect(r.doc.count()).toBe(r.spans.length);
    expect(r.doc.weight()).toBe(r.score.total);
    expect(r.doc.paragraphs[1].spans().map((s) => s.ruleId)).toContain('A-9');
  });
});

describe('어휘 탐지와 제외 규칙', () => {
  it('어휘가 걸리면 장르별 처방·바꿀 때·둘 때가 붙는다', () => {
    const span = analyze('이 교육은 직원의 잠재력을 잠금 해제한다.', '보고서').spans.find((s) => s.ruleId === 'AST-01');
    expect(span?.prescription).toContain('발휘');
    expect(span?.changeWhen).toBeTruthy();
    expect(span?.keepWhen).toBeTruthy();
  });

  it('regex_exclude가 앞뒤 12자 안에 있으면 안 걸린다', () => {
    expect(analyze('스마트폰 잠금 해제 방법').spans.some((s) => s.ruleId === 'AST-01')).toBe(false);
  });

  it('직접 인용 안의 어휘는 세지 않는다', () => {
    expect(analyze('그는 "잠재력을 잠금 해제한다"라고 썼다.').spans.some((s) => s.ruleId === 'AST-01')).toBe(false);
  });

  it('겹꺾쇠 인용과 겹낫표 제목 안의 말은 지적으로 세지 않는다', () => {
    const guillemet = analyze('그는 «잠재력을 잠금 해제한다»라고 썼다.');
    expect(guillemet.spans.some((s) => s.ruleId === 'AST-01')).toBe(false);
    expect(guillemet.doc.proseSentences()).toHaveLength(1);
    expect(analyze('그는 «결론적으로 중요합니다»라고 말했습니다.').spans.map((s) => s.ruleId)).not.toContain('D-1');
    expect(analyze('그는 《결론적으로 중요합니다》라고 말했습니다.').spans.map((s) => s.ruleId)).not.toContain('D-1');
  });

  it('겹꺾쇠·겹낫표 밖의 같은 말은 그대로 짚고 너무 긴 인용은 제외하지 않는다', () => {
    expect(analyze('결론적으로 중요합니다.').spans.map((s) => s.ruleId)).toContain('D-1');
    expect(analyze('그는 «결론적으로» 중요합니다.').spans.map((s) => s.ruleId)).toContain('D-1');
    const longQuote = '그는 «' + '글자 '.repeat(80) + '결론적으로 중요합니다»라고 말했습니다.';
    expect(analyze(longQuote).spans.map((s) => s.ruleId)).toContain('D-1');
    const nested = analyze('그는 «그는 “결론적으로 중요합니다”라고 말했다»고 적었다.');
    expect(nested.spans.map((s) => s.ruleId)).not.toContain('D-1');
  });

  it('같은 규칙의 같은 구간은 하나로 병합된다', () => {
    const r = analyze('AI에 의해 생성됐다.');
    const keys = r.spans.map((s) => `${s.ruleId}:${s.start}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('장르 키트', () => {
  it('논문은 A-9를 건너뛰고 일반은 잡는다', () => {
    const text = 'AI에 의해 생성된 이미지다. 도구에 의해 만든 결과도 늘어났다.';
    expect(analyze(text, '논문').spans.some((s) => s.ruleId === 'A-9')).toBe(false);
    expect(analyze(text, '일반').spans.some((s) => s.ruleId === 'A-9')).toBe(true);
  });

  it('메일은 J-1을 건너뛰고 lexicon 처방은 "일반"으로 떨어진다', () => {
    const r = analyze('**비용**과 **시간**, **사람**. 직원의 잠재력을 잠금 해제한다.', '메일');
    expect(r.spans.some((s) => s.ruleId === 'J-1')).toBe(false);
    expect(r.spans.find((s) => s.ruleId === 'AST-01')?.prescription).toContain('발휘');
  });

  it('논문은 A-3 임계값이 4회다', () => {
    const text = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.';
    expect(analyze(text, '논문').spans.some((s) => s.ruleId === 'A-3')).toBe(false);
  });
});

describe('지표 탐지기', () => {
  it('문서 단위 경고만 내고 점수에는 넣지 않는다', () => {
    const text = '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다. 그는 웃습니다.';
    const r = analyze(text);
    expect(r.warnings.map((w) => w.id)).toEqual(expect.arrayContaining(['M-SAME-ENDING', 'M-UNIFORM']));
    expect(r.score.total).toBe(0);
  });

  it('쉼표 문장 비율과 연결어미 뒤 쉼표 비율을 경고한다', () => {
    const r = analyze('비가 오고, 바람이 분다. 해가 지며, 어둡다. 춥지만, 괜찮다. 그래, 좋다.');
    expect(r.warnings.map((w) => w.id)).toEqual(expect.arrayContaining(['M-COMMA', 'M-CONN-COMMA']));
  });

  it('당위로 끝나는 문단이 둘 이상이면 경고하고 하나면 넘긴다', () => {
    const repeated = analyze('비용을 줄여야 한다.\n\n속도를 높여야 한다.\n\n품질을 지켜야 한다.');
    expect(repeated.warnings.find((warning) => warning.id === 'M-DUTY-ENDING')?.value).toBe(3);
    const single = analyze('비용을 줄여야 한다.\n\n품질은 그대로다.');
    expect(single.warnings.map((warning) => warning.id)).not.toContain('M-DUTY-ENDING');
    const hedged = analyze('비용은 줄일 필요가 있다.\n\n속도는 높일 필요가 있다.');
    expect(hedged.warnings.find((warning) => warning.id === 'M-DUTY-ENDING')?.value).toBe(2);
  });
});
