import { describe, expect, it } from 'vitest';
import { buildDocument } from '../src/engine/document';

function sentenceTexts(text: string): string[] {
  return buildDocument(text).sentences().map((sentence) => sentence.text);
}

function visibleTexts(text: string): string[] {
  return buildDocument(text).proseSentences().map((sentence) => sentence.visible);
}

describe('날짜와 약어의 마침표', () => {
  it('점과 공백으로 쓴 날짜는 한 문장으로 묶인다', () => {
    expect(sentenceTexts('회의는 2024. 5. 3.에 열렸다. 결론은 같았다.')).toEqual([
      '회의는 2024. 5. 3.에 열렸다.',
      '결론은 같았다.',
    ]);
    expect(visibleTexts('회의는 2024. 5. 3.에 열렸다. 결론은 같았다.')[0]).toBe(
      '회의는 2024. 5. 3.에 열렸다.',
    );
  });

  it('점만 붙여 쓴 날짜도 본문과 붙는다', () => {
    expect(sentenceTexts('회의는 2024.5.3.에 열렸다. 결론은 같았다.')).toEqual([
      '회의는 2024.5.3.에 열렸다.',
      '결론은 같았다.',
    ]);
  });

  it('문장 맨앞 날짜도 한 문장으로 묶인다', () => {
    expect(sentenceTexts('2024. 5. 3. 회의가 열렸다. 결론은 같았다.')).toEqual([
      '2024. 5. 3. 회의가 열렸다.',
      '결론은 같았다.',
    ]);
  });

  it('연도로 끝나는 문장은 다음 문장과 합쳐지지 않는다', () => {
    expect(sentenceTexts('회의는 2024. 다음 회의는 2025년에 열린다.')).toEqual([
      '회의는 2024.',
      '다음 회의는 2025년에 열린다.',
    ]);
  });

  it('숫자로 시작하는 다음 문장과 앞 문장이 합쳐지지 않는다', () => {
    expect(sentenceTexts('그는 3.5를 샀다. 2024년에는 모두 팔았다.')).toEqual([
      '그는 3.5를 샀다.',
      '2024년에는 모두 팔았다.',
    ]);
  });

  it('공백을 둔 약어도 한 문장으로 묶인다', () => {
    expect(sentenceTexts('경제는 U. S. A. 처럼 자랐다. 한국도 자랐다.')).toEqual([
      '경제는 U. S. A. 처럼 자랐다.',
      '한국도 자랐다.',
    ]);
    expect(sentenceTexts('A. B. C. 세 글자 문장이다. 이것도 문장이다.')).toEqual([
      'A. B. C. 세 글자 문장이다.',
      '이것도 문장이다.',
    ]);
  });

  it('한 글자 약어 뒤에 긴 낱말이 오면 문장을 가른다', () => {
    expect(sentenceTexts('그는 A. 다음 날 떠났다.')).toEqual(['그는 A.', '다음 날 떠났다.']);
  });
});
