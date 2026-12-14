import { describe, expect, it } from 'vitest';
import { highlightSegments } from '../src/history/searchHighlight';

describe('찾은 글자 표시', () => {
  it('대소문자를 가리지 않고 모든 일치 구간을 나눈다', () => {
    expect(highlightSegments('Aiti Check aiti', 'AITI')).toEqual([
      { text: 'Aiti', hit: true },
      { text: ' Check ', hit: false },
      { text: 'aiti', hit: true },
    ]);
  });

  it('찾을 말이 없으면 글자 전체를 그대로 준다', () => {
    expect(highlightSegments('기록 제목', '')).toEqual([{ text: '기록 제목', hit: false }]);
    expect(highlightSegments('기록 제목', '   ')).toEqual([{ text: '기록 제목', hit: false }]);
  });

  it('일치가 없으면 전체를 한 조각으로 준다', () => {
    expect(highlightSegments('기록 제목', '없는말')).toEqual([{ text: '기록 제목', hit: false }]);
  });

  it('앞뒤 공백을 뺀 말로 찾고 정규식 기호도 글자 그대로 본다', () => {
    expect(highlightSegments('점수 (A-3) 확인', ' (a-3) ')).toEqual([
      { text: '점수 ', hit: false },
      { text: '(A-3)', hit: true },
      { text: ' 확인', hit: false },
    ]);
    expect(highlightSegments('C++ 정리', 'C++')).toEqual([
      { text: 'C++', hit: true },
      { text: ' 정리', hit: false },
    ]);
  });

  it('분해된 글자로 낸 검색어도 조합된 글자에서 찾고 원래 글자를 돌려준다', () => {
    expect(highlightSegments('보고서 초안', '보고서'.normalize('NFD'))).toEqual([
      { text: '보고서', hit: true },
      { text: ' 초안', hit: false },
    ]);
  });

  it('조합된 검색어도 분해된 글자에서 찾고 조각을 이어 붙이면 원래 글자와 같다', () => {
    const text = '보고서 초안'.normalize('NFD');
    const segments = highlightSegments(text, '보고');
    expect(segments).toEqual([
      { text: '보고'.normalize('NFD'), hit: true },
      { text: '서 초안'.normalize('NFD'), hit: false },
    ]);
    expect(segments.map((segment) => segment.text).join('')).toBe(text);
  });

  it('초성만으로 찾아도 그 음절 전체를 표시한다', () => {
    expect(highlightSegments('보고서', 'ᄇ')).toEqual([
      { text: '보', hit: true },
      { text: '고서', hit: false },
    ]);
  });

  it('찾은 조각을 이어 붙이면 원래 글자와 같다', () => {
    const text = '하하하 기록 하하하';
    expect(highlightSegments(text, '하하').map((segment) => segment.text).join('')).toBe(text);
  });
});
