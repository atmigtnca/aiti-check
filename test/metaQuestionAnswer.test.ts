import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_BLOG_PROSE, HUMAN_PROSE } from './qualityCorpus';
import { HUMAN_QUESTION_PROSE } from './metaQuestionCorpus';

const questionWarnings = (text: string) =>
  analyze(text).warnings.filter((warning) => warning.id === 'M-META-QUESTION');

const AI_PAIRS = [
  '무엇이 가장 중요할까요? 바로 실행력입니다.',
  '어떤 자세가 필요할까요? 그것은 꾸준함입니다.',
  '무엇이 성공을 가를까요? 답은 기술이 아니라 태도입니다.',
  '어떻게 시작해야 할까요? 바로 오늘입니다.',
  '무엇이 우리를 성장하게 할까요? 그것은 실패를 대하는 자세입니다.',
  '무엇이 가장 큰 변화일까요? 정답은 일하는 방식입니다.',
  '왜 지금 변화해야 할까요? 그 이유는 분명합니다.',
  '왜일까요? 이유는 간단합니다.',
  '무엇 때문일까요? 이유는 의외로 단순합니다.',
  '어떻게 하면 회의 시간을 줄일 수 있을까요? 비결은 의외로 간단합니다.',
  '왜 지금 시작해야 할까요? 핵심은 타이밍입니다.',
  '무엇이 가장 중요할까요? 핵심은 꾸준함입니다.',
];

const HUMAN_PAIRS = [
  '무엇을 먼저 준비해야 할까요? 체크리스트는 다음과 같습니다. 신분증과 예약 확인서를 챙기세요.',
  '어떻게 신청하나요? 온라인으로 신청하시면 됩니다. 처리 기간은 영업일 기준 3일입니다.',
  '왜 문이 안 열릴까요? 비밀번호를 다시 확인해 보세요. 그래도 안 되면 관리실로 연락해 주세요.',
  '무엇이 가장 중요할까요? 저는 체력이라고 생각합니다. 잠을 잘 자야 오래 버팁니다.',
  '그렇다면 다음 순서는 어떻게 됩니까? 회의가 끝난 뒤 자료를 배포하겠습니다.',
  '왜일까요? 저는 오래된 재료 때문이라고 생각합니다. 어머니가 그렇게 말씀해 주셨습니다.',
];

describe('물음에 바로 답하는 쌍', () => {
  it('두 문장짜리 글에서 바로·그것은·답은으로 답하는 물음을 짚고 문장 범위를 준다', () => {
    for (const text of AI_PAIRS) {
      const warnings = questionWarnings(text);
      expect(warnings, text).toHaveLength(1);
      expect(warnings[0].value, text).toBe(1);
      expect(warnings[0].message, text).toContain('걸린 문장: 1번째');
      expect(warnings[0].sentenceRange, text).toEqual({ first: 1, last: 2 });
    }
  });

  it('긴 글에서 전략을 묻는 물음과 겹쳐도 한 번만 센다', () => {
    const text =
      '디지털 전환은 이제 선택이 아닌 필수입니다. 기업들은 앞다투어 디지털 전환을 추진하고 있으며, 이는 생존을 위한 핵심 과제가 되었습니다. 그렇다면 성공적인 디지털 전환을 위한 방법은 무엇일까요? 바로 작은 업무부터 자동화하는 것입니다. 다음으로 데이터를 정리합니다.';
    const warnings = questionWarnings(text);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(1);
    expect(warnings[0].sentenceRange).toEqual({ first: 3, last: 4 });
  });

  it('첫 문장의 왜 물음에 이유는·비결은으로 바로 답해도 긴 글에서 짚는다', () => {
    const text =
      '왜 생산성이 떨어질까요? 이유는 간단합니다. 회의가 너무 많기 때문입니다. 팀 일정을 줄여 보세요. 결과를 기록해 두세요.';
    const warnings = questionWarnings(text);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(1);
    expect(warnings[0].sentenceRange).toEqual({ first: 1, last: 2 });
  });

  it('긴 글 중간에서 이유는·핵심은으로 바로 답하는 물음도 짚는다', () => {
    const reasonText =
      '요즘 팀 분위기가 무겁습니다. 왜 그럴까요? 이유는 분명합니다. 업무가 쌓여 있기 때문입니다. 조금씩 나눠 보세요.';
    const reasonWarnings = questionWarnings(reasonText);
    expect(reasonWarnings).toHaveLength(1);
    expect(reasonWarnings[0].value).toBe(1);
    expect(reasonWarnings[0].sentenceRange).toEqual({ first: 2, last: 3 });
    const coreText =
      '좋은 습관은 하루아침에 생기지 않습니다. 작은 실천이 쌓여야 합니다. 왜 꾸준히 못할까요? 핵심은 타이밍입니다. 아침에 물 한 잔을 마시는 일부터 시작합니다.';
    const coreWarnings = questionWarnings(coreText);
    expect(coreWarnings).toHaveLength(1);
    expect(coreWarnings[0].sentenceRange).toEqual({ first: 3, last: 4 });
  });

  it('첫 문장의 비결은 물음 쌍도 긴 글에서 짚는다', () => {
    const text =
      '어떻게 하면 회의 시간을 줄일 수 있을까요? 비결은 의외로 간단합니다. 안건을 미리 보내기 때문입니다. 참석 범위를 좁혀 보세요.';
    const warnings = questionWarnings(text);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(1);
    expect(warnings[0].sentenceRange).toEqual({ first: 1, last: 2 });
  });

  it('실제 안내·상담 문답은 짚지 않는다', () => {
    for (const text of HUMAN_PAIRS) {
      expect(questionWarnings(text), text).toEqual([]);
    }
  });

  it('사람이 쓴 산문·블로그·물음 표본에는 이 경고가 없다', () => {
    const texts = [...HUMAN_PROSE, ...HUMAN_BLOG_PROSE, ...HUMAN_QUESTION_PROSE];
    expect(texts.flatMap((text) => questionWarnings(text))).toEqual([]);
  });

  it('보고서·논문·메일에서는 바로 답하는 쌍도 짚지 않는다', () => {
    for (const genre of ['보고서', '논문', '메일'] as const) {
      const warnings = analyze(AI_PAIRS[0], genre).warnings.filter((warning) => warning.id === 'M-META-QUESTION');
      expect(warnings, genre).toEqual([]);
    }
  });

  it('답이 없는 물음만으로는 짧은 글을 짚지 않는다', () => {
    expect(questionWarnings('이 일을 어떻게 하면 좋을까요?')).toEqual([]);
    expect(questionWarnings('무엇이 가장 중요할까요? 꾸준히 해 나가는 게 좋을 것 같습니다.')).toEqual([]);
  });
});
