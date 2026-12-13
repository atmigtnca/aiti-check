import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import type { Genre } from '../src/engine/types';

const warningIds = (text: string, genre: Genre) => analyze(text, genre).warnings.map((warning) => warning.id);

const commaSentences = (withComma: number, total: number) =>
  Array.from({ length: total }, (_, index) => (index < withComma ? '비가 오고, 바람이 분다.' : '해가 진다.')).join(' ');

const sameEndingSentences = (count: number) =>
  Array.from({ length: count }, (_, index) => `그는 ${index}번째 일을 맡습니다.`).join(' ');

describe('장르별 문서 경고 문턱', () => {
  it('쉼표 든 문장이 65퍼센트 이하면 일반 글에서 쉼표 비율을 경고하지 않는다', () => {
    expect(warningIds(commaSentences(3, 5), '일반')).not.toContain('M-COMMA');
    expect(warningIds(commaSentences(4, 5), '일반')).toContain('M-COMMA');
  });

  it('메일 글은 쉼표 든 문장이 70퍼센트를 넘어야 쉼표 비율을 경고한다', () => {
    expect(warningIds(commaSentences(3, 5), '메일')).not.toContain('M-COMMA');
    expect(warningIds(commaSentences(4, 5), '메일')).toContain('M-COMMA');
  });

  it('보고서 글은 같은 종결어미가 일곱 문장 이어져야 경고한다', () => {
    expect(warningIds(sameEndingSentences(6), '보고서')).not.toContain('M-SAME-ENDING');
    const warning = analyze(sameEndingSentences(7), '보고서').warnings.find((item) => item.id === 'M-SAME-ENDING');
    expect(warning?.value).toBe(7);
  });

  it('논문 글은 같은 종결어미가 여덟 문장 이어져야 경고한다', () => {
    expect(warningIds(sameEndingSentences(7), '논문')).not.toContain('M-SAME-ENDING');
    const warning = analyze(sameEndingSentences(8), '논문').warnings.find((item) => item.id === 'M-SAME-ENDING');
    expect(warning?.value).toBe(8);
  });

  it('일반 글은 같은 종결어미 네 문장 연속 경고와 메일 글 여섯 문장 연속 경고를 그대로 둔다', () => {
    expect(warningIds(sameEndingSentences(4), '일반')).toContain('M-SAME-ENDING');
    expect(warningIds(sameEndingSentences(5), '메일')).not.toContain('M-SAME-ENDING');
    expect(warningIds(sameEndingSentences(6), '메일')).toContain('M-SAME-ENDING');
  });
});
