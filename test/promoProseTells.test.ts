import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { POLITE_AI_PROSE, POLITE_HUMAN_PROSE } from './politeCorpus';

const spansOf = (text: string) => analyze(text).spans;
const idsOf = (text: string, ruleId: string): string[] => spansOf(text).filter((span) => span.ruleId === ruleId).map((span) => span.text);

describe('평가·홍보 상투구 탐지', () => {
  it('홍보·동향·이분법 상투구가 있는 AI 글 여섯 편을 모두 짚는다', () => {
    const targeted = [1, 2, 4, 5, 7, 9].map((index) => POLITE_AI_PROSE[index]);
    const missed = targeted.filter((text) => spansOf(text).length === 0);
    expect(missed).toEqual([]);
  });

  it('사람이 쓴 정중한 글 열 편에는 걸린 곳이 없다', () => {
    expect(POLITE_HUMAN_PROSE.flatMap((text) => spansOf(text).map((span) => `${span.ruleId}:${span.text}`))).toEqual([]);
  });

  it('"편리함을 더해", "돋보입니다" 같은 홍보 문구를 A-25로 짚는다', () => {
    expect(idsOf('이 제품은 일상에 편리함을 더해 줍니다. 무엇보다 사용자 중심의 인터페이스가 돋보입니다.', 'A-25')).toEqual([
      '편리함을 더해',
      '사용자 중심의 인터페이스',
      '돋보입니다',
    ]);
    expect(idsOf('이 제품은 배터리가 오래갑니다. 하루 종일 써도 40%가 남습니다.', 'A-25')).toEqual([]);
  });

  it('"기여했습니다", "향후에는 ~ 계획입니다" 마무리를 A-26으로 짚는다', () => {
    expect(idsOf('이번 캠페인은 브랜드 인지도를 높이는 데 기여했습니다. 향후에는 온라인 채널을 확대할 계획입니다.', 'A-26')).toEqual([
      '높이는 데 기여했',
      '향후에는 온라인 채널을 확대할 계획입니다',
    ]);
    expect(idsOf('참여자 수는 전년 대비 25% 늘었습니다. 다음 달에 온라인 채널을 넓힙니다.', 'A-26')).toEqual([]);
  });

  it('업계 동향 "부상" 단정을 A-27로 짚고 부상 사고는 넘긴다', () => {
    expect(idsOf('라이브 커머스가 새로운 채널로 부상했습니다.', 'A-27')).toEqual(['채널로 부상했']);
    expect(idsOf('그 선수는 경기 중 부상을 입었다.', 'A-27')).toEqual([]);
  });

  it('"기회와 도전" 이분법을 D-16으로 짚는다', () => {
    expect(idsOf('이는 새로운 기회와 도전을 동시에 제시합니다.', 'D-16')).toEqual(['새로운 기회와 도전']);
    expect(idsOf('이번 채용은 좋은 기회다. 준비할 것이 남았다.', 'D-16')).toEqual([]);
  });

  it('부정 대구로 강조하는 마무리를 D-17로 짚는다', () => {
    expect(idsOf('기후 위기는 이제 먼 미래의 문제가 아닙니다.', 'D-17')).toEqual(['먼 미래의 문제가 아닙니다']);
    expect(idsOf('정답은 하나가 아닙니다.', 'D-17')).toEqual(['정답은 하나가 아닙니다']);
    expect(idsOf('그 문제는 다음 회의에서 다룹니다.', 'D-17')).toEqual([]);
  });
});

describe('공동체 호소', () => {
  it('"모두가 함께 노력"을 A-34로 짚는다', () => {
    expect(spansOf('개인과 기업, 정부 모두가 함께 노력해야 합니다.').map((span) => span.ruleId)).toContain('A-34');
    expect(spansOf('우리 모두 관심을 가져야 합니다.').map((span) => span.ruleId)).toContain('A-34');
  });

  it('행동 요구가 없으면 짚지 않는다', () => {
    expect(spansOf('우리 모두 점심을 먹었다.').map((span) => span.ruleId)).not.toContain('A-34');
    expect(spansOf('우리 사회는 빠르게 늙고 있다.').map((span) => span.ruleId)).not.toContain('A-34');
  });
});
