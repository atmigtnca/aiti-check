import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const metaWarnings = (text: string) => analyze(text).warnings.filter((warning) => warning.id.startsWith('M-META'));
const BODY = '예산은 분기마다 다시 짠다. 남은 돈은 다음 달로 넘긴다. 비상금은 세 달 치를 모은다.';

describe('도입 예고 변형', () => {
  it('시간·편 예고와 시작 동사와 오늘 머리말을 짚는다', () => {
    const openers = [
      '오늘 주식 시장의 흐름을 살펴보겠습니다.',
      '그럼 지금부터 시작해 보겠습니다.',
      '지금부터 시작하겠습니다.',
      '오늘은 장보기 요령을 시작해 보겠습니다.',
      '이 시간에는 예산 편성 요령을 정리해 보겠습니다.',
      '이번 시간에는 예산 편성 요령을 정리해 보겠습니다.',
    ];
    for (const opener of openers) {
      const warnings = metaWarnings(`${opener} ${BODY}`);
      expect(warnings.map((warning) => warning.id), opener).toEqual(['M-META-OPEN']);
    }
  });

  it('머리말 없이 주제를 가리키며 예고 동사로 끝나는 문장을 짚는다', () => {
    const warnings = metaWarnings(
      '재테크의 기본 원리에 대해 알아보겠습니다. 수입과 지출을 기록한다. 비상금을 마련한다.',
    );
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ id: 'M-META-OPEN', value: 1 });
  });

  it('여러분으로 시작해 혹시로 잇는 고민 질문을 수사 의문으로 짚는다', () => {
    const warnings = metaWarnings(`여러분, 혹시 이런 고민 해보신 적 있으신가요? ${BODY} 가계부를 먼저 적는 편이 좋다.`);
    expect(warnings.map((warning) => warning.id)).toEqual(['M-META-QUESTION']);
  });

  it('지난 일을 말하는 문장과 설명 예고는 도입 예고로 보지 않는다', () => {
    expect(metaWarnings(`이 문제에 대해 알아보았다. 결과는 예상보다 좋았다. ${BODY}`)).toEqual([]);
    expect(metaWarnings(`주제에 대해 설명하겠습니다. ${BODY}`)).toEqual([]);
    expect(metaWarnings(`오늘 날씨를 살펴보았다. ${BODY}`)).toEqual([]);
    expect(metaWarnings('안녕하세요, 다음 주 화요일 회의 시간을 3시로 옮겨도 될까요? 참석자는 네 명입니다. 장소는 5층 회의실입니다.')).toEqual([]);
  });
});

describe('마무리 부탁 변형', () => {
  it('구독·좋아요·공감 부탁과 다음에도 만나요를 마지막 문장에서 짚는다', () => {
    const closers = [
      '구독과 좋아요 부탁드려요.',
      '좋아요와 구독도 부탁드립니다.',
      '공감 버튼 한 번씩만 눌러 주세요.',
      '댓글로 여러분의 생각을 남겨 주세요.',
      '다음에도 유익한 내용으로 만나요.',
    ];
    for (const closer of closers) {
      const warnings = metaWarnings(`${BODY} ${closer}`);
      expect(warnings.map((warning) => warning.id), closer).toEqual(['M-META-CLOSE']);
    }
  });

  it('구독자 수 이야기와 다음에도 묻는 문장은 마무리 부탁으로 보지 않는다', () => {
    expect(metaWarnings(`채널을 시작한 뒤 구독자 수가 늘었다. ${BODY} 반응이 좋아서 다행이다.`)).toEqual([]);
    expect(metaWarnings(`${BODY} 다음에도 비가 올까요?`)).toEqual([]);
  });
});
