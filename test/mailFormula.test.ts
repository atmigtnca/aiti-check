import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { WARNING_ACTIONS } from '../src/prompt/exportTemplate';
import { hitDigest } from '../src/prompt/hitDigest';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { AI_MAIL_PROSE, HUMAN_MAIL_PROSE } from './mailFormulaCorpus';

const mailWarnings = (text: string, genre: '일반' | '보고서' | '논문' | '메일' = '메일') =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-MAIL-FORMULA');

describe('형식만 남은 메일 문장 경고', () => {
  it('인사·감사·요청만 있는 AI 메일 열 편을 모두 경고한다', () => {
    for (const text of AI_MAIL_PROSE) expect(mailWarnings(text), text).toMatchObject([{ id: 'M-MAIL-FORMULA', name: '형식만 남은 메일 문장' }]);
  });

  it('일정·수치·품목을 담은 사람 메일 여덟 편은 경고하지 않는다', () => {
    for (const text of HUMAN_MAIL_PROSE) expect(mailWarnings(text), text).toEqual([]);
  });

  it('구체적인 숫자가 한 곳이라도 있으면 형식 문장이 겹쳐도 경고하지 않는다', () => {
    const text = '안녕하세요. 회의 자료 전달드립니다. 확인 부탁드립니다. 3시 회의에서 뵙겠습니다.';
    expect(mailWarnings(text)).toEqual([]);
  });

  it('요일이 들어간 메일은 연락·감사 마무리가 겹쳐도 경고하지 않는다', () => {
    const text = '안녕하세요. 회의 자료 보내드립니다. 목요일 오전까지 수정해 보내겠습니다. 궁금하신 점은 연락해 주세요. 확인 부탁드립니다.';
    expect(mailWarnings(text)).toEqual([]);
  });

  it('메일이 아니면 같은 문장도 경고하지 않는다', () => {
    for (const genre of ['일반', '보고서', '논문'] as const) expect(mailWarnings(AI_MAIL_PROSE[0], genre), genre).toEqual([]);
  });

  it('네 문장 미만이거나 형식 문장이 한 개뿐이면 경고하지 않는다', () => {
    expect(mailWarnings('안녕하세요. 확인 부탁드립니다. 감사합니다.')).toEqual([]);
    expect(mailWarnings('안녕하세요. 자료를 정리했습니다. 검토해 보았습니다. 회의록도 함께 정리했습니다.')).toEqual([]);
  });

  it('프롬프트의 문서 전체 절과 복사문 처방에 고칠 행동을 적는다', () => {
    const result = analyze(AI_MAIL_PROSE[0], '메일');
    const prompt = rewritePrompt(result);
    expect(prompt).toContain('[문서 전체]');
    expect(prompt).toContain('형식만 남은 메일 문장');
    expect(prompt).toContain(WARNING_ACTIONS['M-MAIL-FORMULA']);
    expect(hitDigest(result)).toContain(`처방: ${WARNING_ACTIONS['M-MAIL-FORMULA']}`);
  });
});
