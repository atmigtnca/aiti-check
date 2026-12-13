import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_MAIL_PROSE } from './mailFormulaCorpus';

const AI_MAIL_WITH_DATES = [
  '안녕하세요. 보내주신 자료 잘 받았습니다. 3월 15일까지 검토하여 회신드리겠습니다. 감사합니다.',
  '안녕하십니까. 요청하신 내용은 확인하였습니다. 금요일까지 회신해 주시기 바랍니다. 협조 감사드립니다.',
  '안녕하세요. 지난번에 말씀하신 일정은 잘 받았습니다. 12월 20일 15:00까지 답변드리겠습니다. 감사합니다.',
  '안녕하세요. 보내주신 견적은 잘 받았습니다. 내일까지 검토 후 회신드리겠습니다. 감사합니다.',
];

const HUMAN_MAIL_WITH_DATES = [
  '안녕하세요. 자료 첨부합니다. 금요일까지 검토 후 회신드리겠습니다. 감사합니다.',
  '안녕하세요. 3월 15일 회의 자료를 첨부합니다. 수량 200개로 확인 부탁드립니다. 감사합니다.',
  '안녕하세요. 회의 자료 전달드립니다. 확인 부탁드립니다. 3시 회의에서 뵙겠습니다.',
  '안녕하세요. 2026년 1월 일정표를 공유드립니다. 7일과 14일은 교육이 있어 회의를 잡기 어렵습니다. 확인 부탁드립니다.',
];

const mailWarnings = (text: string) =>
  analyze(text, '메일').warnings.filter((warning) => warning.id === 'M-MAIL-FORMULA');

describe('날짜를 담은 형식 메일 문장 경고', () => {
  it('날짜가 형식 문장 안에만 있는 AI 메일 네 편을 모두 경고한다', () => {
    for (const text of AI_MAIL_WITH_DATES) expect(mailWarnings(text), text).toMatchObject([{ id: 'M-MAIL-FORMULA' }]);
  });

  it('일정·수량·첨부를 담은 사람 메일과 기존 사람 메일 여섯 편은 경고하지 않는다', () => {
    for (const text of [...HUMAN_MAIL_WITH_DATES, ...HUMAN_MAIL_PROSE]) expect(mailWarnings(text), text).toEqual([]);
  });

  it('형식 문장에 날짜가 섞여도 일반 글에서는 경고하지 않는다', () => {
    for (const text of AI_MAIL_WITH_DATES) expect(analyze(text, '일반').warnings, text).toEqual([]);
  });

  it('내용 문장이 둘 이상이면 날짜가 형식 문장에 있어도 경고하지 않는다', () => {
    const text = '안녕하세요. 보내주신 자료 잘 받았습니다. 지난번 논의도 반영했습니다. 3월 15일까지 검토하여 회신드리겠습니다. 감사합니다.';
    expect(mailWarnings(text)).toEqual([]);
  });
});
