import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_BLOG_PROSE, HUMAN_MAIL_PROSE, HUMAN_PARAGRAPH_PROSE, HUMAN_PROSE, HUMAN_REPORTED_PROSE } from './qualityCorpus';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';

const openWarnings = (text: string, genre: '일반' | '보고서' | '논문' | '메일' = '일반') =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-META-OPEN');

const HUMAN_ALL = [...HUMAN_PROSE, ...HUMAN_BLOG_PROSE, ...HUMAN_PARAGRAPH_PROSE, ...HUMAN_REPORTED_PROSE, ...HUMAN_MAIL_PROSE, ...REALISTIC_HUMAN_PROSE];

describe('상상해 보세요 도입 경고', () => {
  it('첫 문단의 "상상해 보세요" 도입을 M-META-OPEN으로 짚는다', () => {
    const warnings = openWarnings('상상해 보세요. 매일 아침 커피 한 잔으로 하루가 달라집니다. 기록을 시작하면 달라지는 이유를 차례로 봅니다.');
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ id: 'M-META-OPEN', value: 1 });
    expect(warnings[0].message).toContain('"상상해 보세요"');
  });

  it('"한번 상상해 보세요"와 "잠시 눈을 감고 상상해 보세요" 변형도 짚는다', () => {
    const texts = [
      '한번 상상해 보세요. 집에서 일하는 풍경이 눈앞에 펼쳐집니다. 일하는 방식이 달라지는 과정을 봅니다.',
      '잠시 눈을 감고 상상해 보세요. 그때의 감동이 되살아납니다. 현장에서 느낀 일을 차례로 적습니다.',
    ];
    for (const text of texts) {
      expect(openWarnings(text), text).toHaveLength(1);
    }
  });

  it('첫 문단이 아닌 곳의 상상해 보세요는 짚지 않는다', () => {
    const text = '매일 아침 커피 한 잔을 마신다.\n\n상상해 보세요. 하루가 달라지는 풍경을 그려 봅니다.';
    expect(openWarnings(text)).toEqual([]);
  });

  it('상상을 언급만 하는 문장은 짚지 않는다', () => {
    const text = '그는 결과를 상상하며 그림을 그렸다. 학생들은 자리에서 일어나 종이에 모양을 옮겼다.';
    expect(openWarnings(text)).toEqual([]);
  });

  it('보고서 장르에서는 상상해 보세요 도입을 짚지 않는다', () => {
    const text = '상상해 보세요. 매출이 늘어나는 장면입니다. 다음 절에서 수치를 확인합니다.';
    expect(openWarnings(text, '보고서')).toEqual([]);
  });

  it('사람 표본 전체에 상상해 보세요 도입 경고가 없다', () => {
    expect(HUMAN_ALL.flatMap((text) => openWarnings(text))).toEqual([]);
  });
});
