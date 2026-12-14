import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const AI_MAXIM_SENTENCES = [
  '함께하면 더 나은 미래를 만들어 갈 수 있습니다.',
  '노력은 결코 배신하지 않습니다.',
  '이 여정은 결코 쉽지 않겠지만, 끝까지 함께 나아가 봅시다.',
  '성실함은 결코 배신하지 않는다.',
  '함께하면 밝은 미래를 만들어 갈 수 있다.',
  '땀은 배신하지 않습니다.',
  '우리 모두 함께 나아가야 합니다.',
  '작은 실천이 쌓여 기술이 뿌리내릴 사회적 기반을 만든다는 점도 기억해야 한다.',
];

const HUMAN_SENTENCES = [
  '빗물이 모여 큰 웅덩이를 만들었다.',
  '함께하면 더 큰 짐도 나눌 수 있다.',
  '노력 끝에 그는 합격했다.',
  '그녀는 끝까지 함께 나아갔다.',
  '함께 강변을 따라 나아갔다.',
  '노력한 만큼 결과가 나왔다.',
  '김치는 발효 과정에서 신맛이 강해진다.',
  '버스는 평일 오전 7시 40분에 출발한다.',
  '회의는 수요일 오후 3시로 미뤄졌다.',
  '작년 매출은 전년보다 12% 늘었다.',
  '작은 돌이 쌓여 탑을 만든다.',
  '작은 노력이 쌓여 습관이 되었다.',
];

const a29Texts = (text: string): string[] =>
  analyze(text)
    .spans.filter((span) => span.ruleId === 'A-29')
    .map((span) => span.text);

describe('격언 마무리 확장', () => {
  it('"함께하면 더 나은 미래를 만들어 갈 수 있습니다"를 A-29로 짚는다', () => {
    expect(a29Texts(AI_MAXIM_SENTENCES[0]!)).toEqual(['함께하면 더 나은 미래를 만들어 갈 수 있습니다']);
    expect(a29Texts(AI_MAXIM_SENTENCES[4]!)).toEqual(['함께하면 밝은 미래를 만들어 갈 수 있다']);
  });

  it('"노력은 결코 배신하지 않습니다"를 A-29로 짚는다', () => {
    expect(a29Texts(AI_MAXIM_SENTENCES[1]!)).toEqual(['노력은 결코 배신하지 않습니다']);
    expect(a29Texts(AI_MAXIM_SENTENCES[3]!)).toEqual(['성실함은 결코 배신하지 않는다']);
    expect(a29Texts(AI_MAXIM_SENTENCES[5]!)).toEqual(['땀은 배신하지 않습니다']);
  });

  it('"끝까지 함께 나아가 봅시다"를 A-29로 짚는다', () => {
    expect(a29Texts(AI_MAXIM_SENTENCES[2]!)).toEqual(['함께 나아가 봅시다']);
    expect(a29Texts(AI_MAXIM_SENTENCES[6]!)).toEqual(['함께 나아가야 합니다']);
  });

  it('과거형 사실 문장과 일상 문장은 A-29로 짚지 않는다', () => {
    for (const text of HUMAN_SENTENCES) expect(a29Texts(text), text).toEqual([]);
  });

  it('작은 실천이 쌓여 사회적 기반을 만든다는 격언도 A-29로 짚는다', () => {
    expect(a29Texts(AI_MAXIM_SENTENCES[7]!)).not.toEqual([]);
    expect(a29Texts(HUMAN_SENTENCES[10]!)).toEqual([]);
    expect(a29Texts(HUMAN_SENTENCES[11]!)).toEqual([]);
  });

  it('한 문장 AI 격언 여덟 편을 모두 짚고 사람 문장 열두 편은 넘긴다', () => {
    const missed = AI_MAXIM_SENTENCES.filter((text) => analyze(text).spans.length === 0);
    expect(missed).toEqual([]);
    expect(HUMAN_SENTENCES.flatMap((text) => analyze(text).spans)).toEqual([]);
  });
});
