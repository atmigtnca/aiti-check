import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { MarkdownReportExport } from '../src/prompt/exportTemplate';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { AI_BULLET_PROSE, HUMAN_PARAGRAPH_PROSE } from './qualityCorpus';

const shortWarnings = (text: string) => analyze(text).warnings.filter((warning) => warning.id === 'M-SHORT-PARAGRAPHS');
const paragraphs = (...parts: string[]) => parts.join('\n\n');

describe('한 문장뿐인 문단 경고', () => {
  it('네 문단 이상이면서 넷 중 셋이 한 문장이면 문단 수와 함께 짚는다', () => {
    const warnings = shortWarnings(paragraphs('첫 문장이다. 이어지는 문장이다.', '둘째 문단이다.', '셋째 문단이다.', '넷째도 한 문장이다.'));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ id: 'M-SHORT-PARAGRAPHS', value: 3 });
    expect(warnings[0].message).toContain('두세 문장 문단으로 만듭니다');
  });

  it('문단 넷 중 둘만 한 문장이면 짚지 않는다', () => {
    const text = paragraphs('첫 문장이다. 이어지는 문장이다.', '둘째 문단이다.', '셋째 문단이다.', '넷째 문장이다. 마지막 문장이다.');
    expect(shortWarnings(text)).toEqual([]);
  });

  it('문단이 셋뿐이면 한 문장 문단이 모두여도 짚지 않는다', () => {
    expect(shortWarnings(paragraphs('첫째다.', '둘째다.', '셋째다.'))).toEqual([]);
  });

  it('사람이 쓴 문단 표본에는 경고가 없다', () => {
    for (const text of HUMAN_PARAGRAPH_PROSE) expect(shortWarnings(text)).toEqual([]);
  });

  it('한 문장 문단만 이어지는 AI 표본을 모두 짚는다', () => {
    for (const text of AI_BULLET_PROSE) {
      const warnings = shortWarnings(text);
      expect(warnings).toHaveLength(1);
      expect(warnings[0].value).toBe(analyze(text).doc.paragraphs.length);
    }
  });

  it('프롬프트와 보고서에 문단을 묶는 지시를 붙인다', () => {
    const result = analyze(paragraphs('첫째다.', '둘째다.', '셋째다.', '넷째다.'));
    expect(rewritePrompt(result)).toContain('이어지는 문장을 묶어 두세 문장 문단으로 만듭니다. 문단 순서와 내용은 그대로 둡니다.');
    expect(rewritePrompt(result)).not.toContain('이어지는 한 문장 문단을 묶어 두세 문장으로 만듭니다.');
    expect(new MarkdownReportExport(result).render()).toContain('한 문장뿐인 문단');
  });
});
