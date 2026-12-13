import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const AI_ONE_SENTENCE = [
  '또한, 다양한 이해관계자와의 협업이 무엇보다 중요하다.',
  '결국 중요한 것은 지속적인 노력과 꾸준한 실천이다.',
  '우리는 이러한 변화를 통해 더 나은 미래를 만들 수 있다.',
  '이처럼 협업은 조직의 성장을 이끄는 핵심 동력이다.',
  '앞으로 이러한 노력이 더욱 빛을 발할 것으로 기대된다.',
  '성공적인 결과를 위해서는 무엇보다 소통이 중요하다.',
  '기술의 발전은 우리 삶을 더욱 풍요롭게 만들고 있다.',
  '이러한 노력들이 모여 결국 큰 변화를 만들어 낼 것이다.',
  '중요한 것은 꺾이지 않는 마음이다.',
  '함께하면 더 큰 시너지를 만들어 낼 수 있습니다.',
];

const HUMAN_ONE_SENTENCE = [
  '김치는 발효 과정에서 신맛이 강해진다.',
  '버스는 평일 오전 7시 40분에 출발한다.',
  '어머니는 내일 장을 보고 오겠다고 하셨다.',
  '이 책은 312쪽이며 가격은 18,000원이다.',
  '그는 자전거를 타고 강변을 따라 달렸다.',
  '회의는 수요일 오후 3시로 미뤄졌다.',
  '빨래는 저녁에 넣고 아침에 꺼낸다.',
  '이 약은 식후 하루 두 번 복용한다.',
  '산책로는 비가 온 뒤 미끄러우니 조심해야 한다.',
  '작년 매출은 전년보다 12% 늘었다.',
];

const idsOf = (text: string, ruleId: string): string[] =>
  analyze(text)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);

describe('한 문장 상투구', () => {
  it('"무엇보다 중요하다" 종결을 D-2로 짚는다', () => {
    expect(idsOf(AI_ONE_SENTENCE[0], 'D-2')).toEqual(['무엇보다 중요하다']);
    expect(idsOf(AI_ONE_SENTENCE[5], 'D-2')).toEqual(['무엇보다 소통이 중요하다']);
    expect(idsOf('목표 설정이 무엇보다 중요합니다.', 'D-2')).toEqual(['무엇보다 중요합니다']);
    expect(idsOf('이 문제는 무엇보다도 기록이 중요합니다.', 'D-2')).toEqual(['무엇보다도 기록이 중요합니다']);
  });

  it('"중요한 것은" 분열문과 "무엇보다 여행은"은 D-2로 짚지 않는다', () => {
    expect(idsOf('무엇보다 중요한 것은 시민들이 직접 참여했다는 점이다.', 'D-2')).toEqual([]);
    expect(idsOf('무엇보다 여행은 잊지 못할 추억을 만들어 줍니다.', 'D-2')).toEqual([]);
  });

  it('"모여 큰 변화를 만들어 낼 것이다"와 "함께하면 더 큰 시너지"를 A-29로 짚는다', () => {
    expect(idsOf(AI_ONE_SENTENCE[7], 'A-29')).toEqual(['이러한 노력들이 모여 결국 큰 변화를 만들어 낼 것이다']);
    expect(idsOf(AI_ONE_SENTENCE[9], 'A-29')).toEqual(['함께하면 더 큰 시너지를 만들어 낼 수 있습니다']);
  });

  it('과거형 사실 문장과 "함께하면 나눌 수 있다"는 A-29로 짚지 않는다', () => {
    expect(idsOf('빗물이 모여 큰 웅덩이를 만들었다.', 'A-29')).toEqual([]);
    expect(idsOf('함께하면 더 큰 짐도 나눌 수 있다.', 'A-29')).toEqual([]);
  });

  it('한 문장 AI 글 열 편 중 아홉 편에서 걸린 곳을 찾고 사실 문장 열 편은 넘긴다', () => {
    const missed = AI_ONE_SENTENCE.filter((text) => analyze(text).spans.length === 0);
    expect(missed).toEqual(['기술의 발전은 우리 삶을 더욱 풍요롭게 만들고 있다.']);
    expect(HUMAN_ONE_SENTENCE.flatMap((text) => analyze(text).spans)).toEqual([]);
  });
});
