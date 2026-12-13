import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { WARNING_ACTIONS } from '../src/prompt/exportTemplate';
import { hitDigest } from '../src/prompt/hitDigest';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { AI_ABSTRACT_ASSERTION_PROSE } from './abstractAssertionCorpus';
import { AI_MAIL_PROSE } from './mailFormulaCorpus';
import { AI_TEASER_PROSE } from './metaQuestionCorpus';
import { AI_PROSE } from './qualityCorpus';

const OPENER_TEXT = '또한 그는 갔다. 따라서 우리는 멈췄다. 그러나 비는 왔다. 그러므로 우리는 돌아왔다. 그리고 밤이 왔다.';
const REPEATED_TEXT = '정책은 바뀌었다. 정책을 확인했다. 정책이 시작됐다. 예산은 그대로였다.';

const warningIds = (text: string, genre: '일반' | '메일' = '일반'): string[] => analyze(text, genre).warnings.map((warning) => warning.id);

describe('문서 경고 처방', () => {
  it('표본에서 나온 문서 경고는 모두 복사문·프롬프트에 실을 처방이 있다', () => {
    const samples = [...AI_PROSE, ...AI_TEASER_PROSE, ...AI_ABSTRACT_ASSERTION_PROSE, OPENER_TEXT, REPEATED_TEXT];
    const ids = [...samples.flatMap((text) => warningIds(text)), ...AI_MAIL_PROSE.flatMap((text) => warningIds(text, '메일'))];
    expect([...new Set(ids)].sort()).toEqual(expect.arrayContaining(['M-OPENER', 'M-REPEAT-WORD', 'M-META-QUESTION', 'M-ABSTRACT-ASSERTION', 'M-MAIL-FORMULA']));
    for (const id of new Set(ids)) expect(WARNING_ACTIONS[id], id).toBeTruthy();
  });

  it('접속사로 시작하는 문장 경고에 복사문 처방을 적는다', () => {
    const result = analyze(OPENER_TEXT);
    expect(result.warnings.map((warning) => warning.id)).toContain('M-OPENER');
    expect(hitDigest(result)).toContain(`접속사로 시작하는 문장: ${result.warnings.find((w) => w.id === 'M-OPENER')!.message}\n  처방: ${WARNING_ACTIONS['M-OPENER']}`);
  });

  it('같은 말 되풀이 경고에 복사문 처방을 적는다', () => {
    const result = analyze(REPEATED_TEXT);
    expect(result.warnings.map((warning) => warning.id)).toContain('M-REPEAT-WORD');
    expect(hitDigest(result)).toContain(`처방: ${WARNING_ACTIONS['M-REPEAT-WORD']}`);
  });

  it('답을 유도하는 물음 경고를 문서 전체 절에 처방과 함께 적는다', () => {
    const result = analyze(AI_TEASER_PROSE[0]);
    expect(result.warnings.map((warning) => warning.id)).toContain('M-META-QUESTION');
    expect(rewritePrompt(result)).toContain(`답을 유도하는 수사 의문문: ${result.warnings.find((w) => w.id === 'M-META-QUESTION')!.message} ${WARNING_ACTIONS['M-META-QUESTION']}`);
  });

  it('메시지에 처방이 이미 든 경고는 처방 절에 같은 지시를 되풀이하지 않고 안전장치만 붙인다', () => {
    const cases = [
      { id: 'M-OPENER', text: OPENER_TEXT, remedy: '접속사를 지우고 앞 문장과 이어 붙이거나 순서를 바꿉니다.', safeguard: '접속사를 지울 때 문장의 뜻은 그대로 둡니다.', duplicated: '접속사로 시작하는 문장은 접속사를 지우거나 앞 문장에 이어 붙입니다.' },
      { id: 'M-REPEAT-WORD', text: REPEATED_TEXT, remedy: '두 번째부터는 지시어나 구체적인 예로 바꿉니다.', safeguard: '수치와 고유명사는 그대로 둡니다.', duplicated: '같은 말이 되풀이된 문장은 두 번째부터' },
      { id: 'M-META-QUESTION', text: AI_TEASER_PROSE[0], remedy: '같은 물음 대신 답을 바로 서술합니다.', safeguard: '물음이 필요한 곳이면 원문의 답을 그대로 옮깁니다.', duplicated: '답을 유도하는 물음은 지우고 답을 바로 서술합니다.' },
      { id: 'M-SHORT-PARAGRAPHS', text: '첫째다.\n\n둘째다.\n\n셋째다.\n\n넷째다.', remedy: '이어지는 문장을 묶어 두세 문장 문단으로 만듭니다.', safeguard: '문단 순서와 내용은 그대로 둡니다.', duplicated: '이어지는 한 문장 문단을 묶어 두세 문장으로 만듭니다.' },
      { id: 'M-DUTY-ENDING', text: '비용을 줄여야 한다.\n\n속도를 높여야 한다.\n\n품질을 지켜야 한다.', remedy: '첫 문단만 남기고 나머지는 당위 문장을 문단 앞·중간으로 옮깁니다.', safeguard: '문단 순서와 내용은 그대로 둡니다.', duplicated: '당위로 끝나는 문단은 첫 문단만 남기고' },
      { id: 'M-META-OPEN', text: '결론부터 말씀드리면 표본이 적어 비교할 수 없다.', remedy: '같은 문장을 지우고 첫 내용부터 시작합니다.', safeguard: '원문에 없는 시점·인물은 더하지 않습니다.', duplicated: '인사말 문장을 지우고 첫 내용부터 바로 시작합니다.' },
      { id: 'M-META-CLOSE', text: '자료를 정리했다. 긴 글 읽어주셔서 감사합니다.', remedy: '같은 문장을 지우고 마지막 내용 문장으로 끝냅니다.', safeguard: '원문에 없는 사실은 더하지 않습니다.', duplicated: '마무리 인사나 댓글 부탁 문장을 지우고 마지막 내용 문장으로 끝냅니다.' },
    ];
    for (const { id, text, remedy, safeguard, duplicated } of cases) {
      const result = analyze(text);
      expect(result.warnings.map((warning) => warning.id), id).toContain(id);
      expect(result.warnings.find((warning) => warning.id === id)!.message, id).toContain(remedy);
      expect(WARNING_ACTIONS[id], id).toBe(safeguard);
      const prompt = rewritePrompt(result);
      expect(prompt, id).toContain(`${remedy} ${safeguard}`);
      expect(prompt, id).not.toContain(duplicated);
      expect(hitDigest(result), id).not.toContain(duplicated);
    }
  });

  it('접속사 경고의 프롬프트는 순서를 바꾸라는 메시지와 순서는 그대로라는 처방이 함께 있지 않다', () => {
    const prompt = rewritePrompt(analyze(OPENER_TEXT));
    expect(prompt).toContain('순서를 바꿉니다.');
    expect(prompt).not.toContain('문장 순서는 그대로 둡니다.');
  });
});
