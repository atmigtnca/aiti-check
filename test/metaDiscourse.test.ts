import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { MarkdownReportExport } from '../src/prompt/exportTemplate';
import { AI_BLOG_PROSE, HUMAN_BLOG_PROSE } from './qualityCorpus';

const metaWarnings = (text: string) => analyze(text).warnings.filter((warning) => warning.id.startsWith('M-META'));

describe('블로그 인사말·마무리 인사 경고', () => {
  it('첫 문단의 도입 인사말과 예고를 문장 수와 함께 짚는다', () => {
    const warnings = metaWarnings('오늘은 재테크 초보자를 위한 습관을 정리해 보겠습니다. 수입과 지출을 기록한다. 비상금을 마련한다.');
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ id: 'M-META-OPEN', value: 1 });
    expect(warnings[0].message).toContain('첫 내용부터 시작합니다');
  });

  it('첫 문단이 아닌 곳의 같은 문장은 짚지 않는다', () => {
    const text = '수입과 지출을 기록한다.\n\n이번 글에서는 기록 방법을 알아보겠습니다. 비상금을 마련한다.';
    expect(metaWarnings(text)).toEqual([]);
  });

  it('마지막 두 문장의 마무리 인사와 댓글 부탁을 짚는다', () => {
    const text = '본문이다. 확인해 보자. 지금까지 방법을 알아보았습니다. 여러분의 생각은 어떠신가요? 댓글로 알려 주세요.';
    const warnings = metaWarnings(text);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ id: 'M-META-CLOSE', value: 2 });
    expect(warnings[0].message).toContain('마지막 내용 문장으로 끝냅니다');
  });

  it('마지막 문단이라도 끝에서 세 번째 이전 문장은 마무리 인사로 보지 않는다', () => {
    const text = '본문이다.\n\n지금까지 방법을 알아보았습니다. 다음으로 예외를 확인한다. 마지막으로 한계를 적는다.';
    expect(metaWarnings(text)).toEqual([]);
  });

  it('인사말이 없는 사람이 쓴 블로그 표본에는 경고를 만들지 않는다', () => {
    for (const text of HUMAN_BLOG_PROSE) expect(metaWarnings(text)).toEqual([]);
  });

  it('AI 블로그 표본은 모두 인사말 경고로 짚는다', () => {
    for (const text of AI_BLOG_PROSE) {
      expect(analyze(text).warnings.some((warning) => warning.id.startsWith('M-META'))).toBe(true);
    }
  });

  it('프롬프트와 보고서에 무엇을 지울지 지시를 붙인다', () => {
    const result = analyze('오늘은 방법을 알아보겠습니다. 기록한다. 지금까지 알아보았습니다.');
    const prompt = rewritePrompt(result);
    expect(prompt).toContain('글 도입 인사말·예고');
    expect(prompt).toContain('인사말 문장을 지우고 첫 내용부터 바로 시작합니다.');
    expect(prompt).toContain('글 마무리 인사·댓글 부탁');
    expect(new MarkdownReportExport(result).render()).toContain('마무리 인사나 댓글 부탁 문장을 지우고 마지막 내용 문장으로 끝냅니다.');
  });
});
