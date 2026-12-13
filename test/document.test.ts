import { describe, expect, it } from 'vitest';
import { buildDocument } from '../src/engine/document';

function texts(text: string): string[] {
  return buildDocument(text).sentences().map((sentence) => sentence.text);
}

describe('문장 경계', () => {
  it('닫는 낫표가 마침표 뒤에 붙어 있어도 그 자리에서 문장을 나눈다', () => {
    expect(texts('「좋다.」 다음 문장이다.')).toEqual(['「좋다.」', '다음 문장이다.']);
  });

  it('전각 마침표·느낌표·물음표도 띄어쓰기 없이 문장을 나눈다', () => {
    expect(texts('그는 좋다。다음 문장이다.')).toEqual(['그는 좋다。', '다음 문장이다.']);
    expect(texts('정말이야！그래.')).toEqual(['정말이야！', '그래.']);
    expect(texts('괜찮아？그럼.')).toEqual(['괜찮아？', '그럼.']);
  });

  it('U.S. 같은 약어의 마침표는 문장 끝으로 치지 않는다', () => {
    expect(texts('U.S. 정부는 발표했다. 그리고 끝났다.')).toEqual(['U.S. 정부는 발표했다.', '그리고 끝났다.']);
    expect(texts('e.g. 이렇게 적는다. 다음이다.')).toEqual(['e.g. 이렇게 적는다.', '다음이다.']);
  });

  it('목록 번호 뒤 마침표는 문장 끝으로 치지 않는다', () => {
    expect(texts('1. 첫째 항목이다. 2. 둘째 항목이다.')).toEqual(['1. 첫째 항목이다.', '2. 둘째 항목이다.']);
  });

  it('괄호 안의 마침표는 괄호가 닫힐 때까지 문장을 끊지 않는다', () => {
    expect(texts('그는 (아마도. 정말로) 웃었다. 다음이다.')).toEqual(['그는 (아마도. 정말로) 웃었다.', '다음이다.']);
  });

  it('닫는 괄호가 없는 글은 그 자리에서 문장을 나눈다', () => {
    expect(texts('그는 (아마도. 정말로 웃었다. 다음이다.')).toEqual(['그는 (아마도.', '정말로 웃었다.', '다음이다.']);
  });

  it('문장 끝 각주 참조 뒤에서도 문장을 나눈다', () => {
    const doc = buildDocument('첫 문장입니다.[^1] 둘째 문장입니다.[^2] 셋째 문장입니다.[^3] 넷째 문장입니다.[^4]');
    expect(doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['첫 문장입니다.', '둘째 문장입니다.', '셋째 문장입니다.', '넷째 문장입니다.']);
  });

  it('낫표와 각주 참조가 함께 붙어도 문장을 나눈다', () => {
    const doc = buildDocument('「좋다.」[^1] 다음 문장이다.');
    expect(doc.proseSentences().map((sentence) => sentence.visible)).toEqual(['「좋다.」', '다음 문장이다.']);
  });

  it('닫는 인용부호 뒤에 조사가 붙으면 아직 문장이 끝나지 않았다', () => {
    expect(texts('그는 “좋다.”라고 말했다. 다음이다.')).toEqual(['그는 “좋다.”라고 말했다.', '다음이다.']);
  });

  it('줄바꿈으로 접힌 한 문장을 문장 둘로 세지 않는다', () => {
    expect(texts('이 문제는 매우\n중요합니다. 다음 문장입니다.')).toEqual(['이 문제는 매우 중요합니다.', '다음 문장입니다.']);
    expect(texts('첫 줄이 여기서\n끝나지 않고\n이어집니다.')).toEqual(['첫 줄이 여기서 끝나지 않고 이어집니다.']);
  });

  it('문장으로 나눈 글은 줄바꿈을 공백 하나로 바꾼 본문을 가진다', () => {
    const [sentence] = buildDocument('이 문제는 매우\n중요합니다.').sentences();
    expect(sentence.text).toBe('이 문제는 매우 중요합니다.');
    expect(sentence.visible).toBe('이 문제는 매우 중요합니다.');
  });

  it('줄 끝 두 칸과 역슬래시는 문장을 나누는 하드 브레이크다', () => {
    expect(texts('첫 줄  \n둘째 줄')).toEqual(['첫 줄', '둘째 줄']);
    expect(texts('첫 줄\\\n둘째 줄')).toEqual(['첫 줄\\', '둘째 줄']);
  });

  it('목록·제목·표 줄과 앞뒤로는 문장을 잇지 않는다', () => {
    expect(texts('- 첫째 항목\n- 둘째 항목')).toEqual(['- 첫째 항목', '- 둘째 항목']);
    expect(texts('# 제목\n본문입니다.')).toEqual(['# 제목', '본문입니다.']);
    expect(texts('| 값 | 설명 |\n본문입니다.')).toEqual(['| 값 | 설명 |', '본문입니다.']);
    expect(texts('> 인용입니다.\n본문입니다.')).toEqual(['> 인용입니다.', '본문입니다.']);
  });

  it('목록 항목이 접힌 줄은 한 문장으로 잇는다', () => {
    expect(texts('- 첫째 항목이\n  이어집니다.')).toEqual(['- 첫째 항목이 이어집니다.']);
  });

  it('문장 번호는 문단이 바뀌어도 이어진다', () => {
    const doc = buildDocument('「첫째다.」\n\n둘째다。셋째다!');
    expect(doc.sentences().map((sentence) => [sentence.index, sentence.text])).toEqual([
      [1, '「첫째다.」'],
      [2, '둘째다。'],
      [3, '셋째다!'],
    ]);
  });
});
