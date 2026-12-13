import { describe, expect, it } from 'vitest';
import { insertPatternSnippet } from '../src/rules/patternSnippets';

describe('정규식 조각 넣기', () => {
  it('커서 자리에 조각을 넣고 커서를 조각 뒤로 옮긴다', () => {
    const result = insertPatternSnippet('또한숫자', '[0-9]+', 2, 2);
    expect(result.pattern).toBe('또한[0-9]+숫자');
    expect(result.caret).toBe(2 + '[0-9]+'.length);
  });

  it('선택한 부분을 조각으로 바꾼다', () => {
    const result = insertPatternSnippet('접속 부사', '(은|는)', 3, 5);
    expect(result.pattern).toBe('접속 (은|는)');
    expect(result.caret).toBe(8);
  });

  it('커서 위치가 범위를 벗어나면 글 끝에 붙인다', () => {
    expect(insertPatternSnippet('또한,', '\\([^)]*\\)', 99, 99)).toEqual({
      pattern: '또한,\\([^)]*\\)',
      caret: 12,
    });
    expect(insertPatternSnippet('또한,', '[.!?]', -4, -1).pattern).toBe('[.!?]또한,');
  });

  it('글이나 조각이 문자열이 아니거나 커서가 숫자가 아니면 빈 글과 글 끝으로 다룬다', () => {
    expect(insertPatternSnippet(null as unknown as string, '[0-9]+', 0, 0)).toEqual({
      pattern: '[0-9]+',
      caret: 6,
    });
    expect(insertPatternSnippet('가나다', null as unknown as string, 1, 2)).toEqual({ pattern: '가다', caret: 1 });
    expect(insertPatternSnippet('가나다', 'X', Number.NaN, Number.NaN)).toEqual({ pattern: '가나다X', caret: 4 });
  });

  it('빈 정규식에도 조각을 넣는다', () => {
    expect(insertPatternSnippet('', '[가-힣]+', 0, 0)).toEqual({ pattern: '[가-힣]+', caret: 6 });
  });
});
