import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { WARNING_ACTIONS } from '../src/prompt/exportTemplate';
import { hitDigest } from '../src/prompt/hitDigest';
import {
  AI_BLOG_PROSE,
  HUMAN_BLOG_PROSE,
  HUMAN_MAIL_PROSE,
  HUMAN_PARAGRAPH_PROSE,
  HUMAN_PROSE,
  HUMAN_REPORTED_PROSE,
} from './qualityCorpus';

const ENUMERATION =
  '먼저 속도를 높였습니다. 다음으로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 이 변화는 우리 생활에 큰 영향을 줄 것입니다.';

const sequenceWarningsOf = (text: string) => analyze(text).warnings.filter((warning) => warning.id === 'M-SEQUENCE');

describe('순서 표지 열거 문서 경고', () => {
  it('"먼저·다음으로·마지막으로"로 문장을 시작한 글에서 M-SEQUENCE 경고를 낸다', () => {
    const warnings = sequenceWarningsOf(ENUMERATION);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].name).toBe('순서 표지 열거');
    expect(warnings[0].value).toBe(3);
    expect(warnings[0].message).toContain('순서 표지');
  });

  it('재테크 블로그 표본처럼 실제 AI 글의 세 표지를 순서대로 쓰면 경고한다', () => {
    expect(sequenceWarningsOf(AI_BLOG_PROSE[1]).map((warning) => warning.value)).toEqual([3]);
  });

  it('표지에 조사 "는"이 붙은 변형도 순서대로 쓰이면 경고한다', () => {
    const particleForm =
      '먼저는 속도를 높였습니다. 다음으로는 가격을 낮췄습니다. 마지막으로는 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(particleForm).map((warning) => warning.value)).toEqual([3]);
    const afterParticles =
      '우선은 속도를 높였습니다. 그다음으로는 가격을 낮췄습니다. 끝으로는 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(afterParticles).map((warning) => warning.value)).toEqual([3]);
    const openingClosing =
      '처음에는 속도를 높였습니다. 두 번째로는 가격을 낮췄습니다. 마지막에는 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(openingClosing).map((warning) => warning.value)).toEqual([3]);
  });

  it('"첫째로·둘째로" 번호 표지도 시작·중간 표지로 경고한다', () => {
    const numbered =
      '첫째로 속도를 높였습니다. 둘째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(numbered).map((warning) => warning.value)).toEqual([3]);
  });

  it('"셋째로·넷째로·세 번째로" 번호 표지도 중간 표지로 경고한다', () => {
    const third =
      '첫째로 속도를 높였습니다. 셋째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(third).map((warning) => warning.value)).toEqual([3]);
    const fourth =
      '먼저 속도를 높였습니다. 넷째로 가격을 낮췄습니다. 끝으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(fourth).map((warning) => warning.value)).toEqual([3]);
    const ordinalThird =
      '처음에는 속도를 높였습니다. 세 번째로 가격을 낮췄습니다. 마지막에는 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(ordinalThird).map((warning) => warning.value)).toEqual([3]);
  });

  it('간격을 둔 "그 다음으로"와 쉼표만 붙은 "다음,"도 중간 표지로 경고한다', () => {
    const spacedNext =
      '먼저 속도를 높였습니다. 그 다음으로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(spacedNext).map((warning) => warning.value)).toEqual([3]);
    const commaNext =
      '우선 속도를 높였습니다. 다음, 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(commaNext).map((warning) => warning.value)).toEqual([3]);
  });

  it('시작 표지가 없거나 순서가 뒤집히면 새 중간 표지로도 경고하지 않는다', () => {
    const noFirst =
      '셋째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 속도를 높였습니다.';
    expect(sequenceWarningsOf(noFirst)).toEqual([]);
    const reversedThird =
      '셋째로 가격을 낮췄습니다. 첫째로 속도를 높였습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(reversedThird)).toEqual([]);
    const bareNextNoun =
      '먼저 속도를 높였습니다. 다음 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(bareNextNoun)).toEqual([]);
  });

  it('조사가 붙은 표지도 순서가 뒤집히면 경고하지 않는다', () => {
    const reversed =
      '마지막으로는 디자인을 바꿨습니다. 먼저는 속도를 높였습니다. 다음으로는 가격을 낮췄습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(reversed)).toEqual([]);
  });

  it('한 문장 안에 표지가 나란히 있는 글에서는 경고하지 않는다', () => {
    expect(sequenceWarningsOf('먼저 아이를 씻기고, 다음으로 이를 닦고, 마지막으로 책을 읽어 주었다.')).toEqual([]);
  });

  it('문장 중간에 있는 표지로는 경고하지 않는다', () => {
    expect(sequenceWarningsOf('속도를 먼저 높였습니다. 가격을 다음으로 낮췄습니다. 디자인을 마지막으로 바꿨습니다.')).toEqual(
      [],
    );
  });

  it('표지 순서가 뒤집힌 글에서는 경고하지 않는다', () => {
    expect(sequenceWarningsOf('마지막으로 디자인을 바꿨습니다. 먼저 속도를 높였습니다. 다음으로 가격을 낮췄습니다.')).toEqual(
      [],
    );
  });

  it('시작 표지와 중간 표지만 있는 글에서는 경고하지 않는다', () => {
    expect(sequenceWarningsOf('먼저 속도를 높였습니다. 다음으로 가격을 낮췄습니다. 품질을 확인했습니다.')).toEqual([]);
  });

  it('사람이 쓴 표본 서른두 편에서는 순서 표지 경고를 내지 않는다', () => {
    const people = [
      ...HUMAN_PROSE,
      ...HUMAN_BLOG_PROSE,
      ...HUMAN_MAIL_PROSE,
      ...HUMAN_PARAGRAPH_PROSE,
      ...HUMAN_REPORTED_PROSE,
    ];
    expect(people).toHaveLength(32);
    expect(people.flatMap((text) => sequenceWarningsOf(text))).toEqual([]);
  });

  it('"첫 번째로·첫번째로"도 시작 표지로 세어 사슬을 잇는다', () => {
    const spacedFirst =
      '첫 번째로 속도를 높였습니다. 두 번째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(spacedFirst).map((warning) => warning.value)).toEqual([3]);
    const tightFirst =
      '첫번째로 속도를 높였습니다. 둘째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(tightFirst).map((warning) => warning.value)).toEqual([3]);
  });

  it('다섯째로·여섯째로 같은 다섯째 이후 번호도 중간 표지로 경고한다', () => {
    const fifth =
      '첫째로 속도를 높였습니다. 다섯째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(fifth).map((warning) => warning.value)).toEqual([3]);
    const sixth =
      '첫째로 속도를 높였습니다. 여섯째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(sixth).map((warning) => warning.value)).toEqual([3]);
    const fifthOrdinal =
      '첫째로 속도를 높였습니다. 다섯 번째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(fifthOrdinal).map((warning) => warning.value)).toEqual([3]);
  });

  it('숫자 번째 표지도 시작·중간 표지로 경고한다', () => {
    const numbered =
      '1번째로 속도를 높였습니다. 2번째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(numbered).map((warning) => warning.value)).toEqual([3]);
    const fifthNumbered =
      '첫째로 속도를 높였습니다. 5번째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(fifthNumbered).map((warning) => warning.value)).toEqual([3]);
  });

  it('번호 표지가 시작 없이 나오거나 한 문장 안에만 있으면 경고하지 않는다', () => {
    const noFirst =
      '다섯 번째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 속도를 높였습니다.';
    expect(sequenceWarningsOf(noFirst)).toEqual([]);
    const oneSentence =
      '첫 번째로 속도를 높였고 다섯째로 가격을 낮췄으며 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(oneSentence)).toEqual([]);
    const repeatedFirst =
      '첫 번째로 속도를 높였습니다. 첫 번째로 가격을 낮췄습니다. 마지막으로 디자인을 바꿨습니다. 결과가 좋았습니다.';
    expect(sequenceWarningsOf(repeatedFirst)).toEqual([]);
  });

  it('복사문 경고 줄에 순서 표지를 지우라는 처방을 붙인다', () => {
    const result = analyze(ENUMERATION);
    expect(hitDigest(result)).toContain(`처방: ${WARNING_ACTIONS['M-SEQUENCE']}`);
  });
});
