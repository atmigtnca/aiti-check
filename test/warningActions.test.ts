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
});
