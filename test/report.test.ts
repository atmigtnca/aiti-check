import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { prioritySentences } from '../src/engine/priority';
import { MarkdownReportExport } from '../src/prompt/exportTemplate';

describe('Markdown 보고서 표', () => {
  it('두 번 이상 걸린 규칙을 횟수순 요약으로 덧붙인다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.');
    const md = new MarkdownReportExport(result).render();
    expect(md).toContain('## 반복된 규칙');
    expect(md).toContain('A-3 "~에 있어(서)": 3회');
  });

  it('저장한 제목과 메모를 보고서 머리에 적는다', () => {
    const result = analyze('이 문제에 있어 중요하다.');
    const md = new MarkdownReportExport(result, { title: '첫 기록', memo: '두 번째로 볼 글' }).render();
    expect(md).toContain('- 기록: 첫 기록');
    expect(md).toContain('- 메모: 두 번째로 볼 글');
    expect(md.indexOf('- 기록:')).toBeLessThan(md.indexOf('- 장르:'));
  });

  it('메모가 비면 메모 줄을 넣지 않고 새 줄은 한 줄로 눕힌다', () => {
    const result = analyze('이 문제에 있어 중요하다.');
    const md = new MarkdownReportExport(result, { title: '제목\n둘째 줄', memo: '  ' }).render();
    expect(md).toContain('- 기록: 제목 둘째 줄');
    expect(md).not.toContain('- 메모:');
    expect(new MarkdownReportExport(result).render()).not.toContain('- 기록:');
  });

  it('먼저 고칠 문장을 가중치 순서로 원문과 함께 적는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.');
    const md = new MarkdownReportExport(result).render();
    const priorities = prioritySentences(result);
    const texts = new Map(result.doc.sentences().map((sentence) => [sentence.index, sentence.text]));
    expect(priorities).toHaveLength(3);
    expect(md).toContain('## 먼저 고칠 문장');
    expect(md.indexOf('## 먼저 고칠 문장')).toBeLessThan(md.indexOf('## 반복된 규칙'));
    for (const sentence of priorities) {
      expect(md).toContain(`${sentence.number}번 · 가중치 ${sentence.weight} · ${sentence.rules.join(', ')}: "${texts.get(sentence.number)}"`);
    }
    expect(md.indexOf(`- ${priorities[0].number}번`)).toBeLessThan(md.indexOf(`- ${priorities[1].number}번`));
  });

  it('문서 경고에 무엇을 고칠지 지시를 붙인다', () => {
    const result = analyze('그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.');
    const md = new MarkdownReportExport(result).render();
    expect(md).toContain('## 문서 경고');
    expect(md).toContain('같은 종결어미 연속: 같은 종결어미가 4문장 연속됩니다. 연속된 문장의 끝을 서로 다른 어미로 바꿉니다. 뜻과 말투는 그대로 둡니다.');
  });

  it('걸린 곳이 없으면 먼저 고칠 문장 절을 넣지 않는다', () => {
    const md = new MarkdownReportExport(analyze('좋은 날이다.')).render();
    expect(md).not.toContain('## 먼저 고칠 문장');
    expect(md).toContain('걸린 곳이 없습니다');
  });

  it('셀 안의 세로줄과 줄바꿈이 표를 깨지 않는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.');
    result.spans = result.spans.map((span) => ({ ...span, text: '표|안\n줄' }));
    const md = new MarkdownReportExport(result).render();
    expect(md).toContain('표\\|안 줄');
    expect(md.split('\n').filter((line) => line.startsWith('| 1 |'))).toHaveLength(1);
  });
});
