import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { MarkdownReportExport } from '../src/prompt/exportTemplate';

describe('Markdown 보고서 표', () => {
  it('두 번 이상 걸린 규칙을 횟수순 요약으로 덧붙인다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.');
    const md = new MarkdownReportExport(result).render();
    expect(md).toContain('## 반복된 규칙');
    expect(md).toContain('A-3 "~에 있어(서)": 3회');
  });

  it('셀 안의 세로줄과 줄바꿈이 표를 깨지 않는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.');
    result.spans = result.spans.map((span) => ({ ...span, text: '표|안\n줄' }));
    const md = new MarkdownReportExport(result).render();
    expect(md).toContain('표\\|안 줄');
    expect(md.split('\n').filter((line) => line.startsWith('| 1 |'))).toHaveLength(1);
  });
});
