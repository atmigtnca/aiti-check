import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { prioritySentences } from '../src/engine/priority';
import { MarkdownReportExport } from '../src/prompt/exportTemplate';
import { ruleScoreImpacts } from '../src/engine/scoreImpact';
import { spanKey } from '../src/prompt/promptBuilder';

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
    expect(md).toContain('같은 종결어미 연속: 같은 종결어미("니다")가 4문장 연속됩니다. 걸린 문장: 1~4번째. 연속된 문장의 끝을 서로 다른 어미로 바꿉니다. 뜻과 말투는 그대로 둡니다.');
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

  it('표 구분선 바로 아래에 첫 행이 붙고 본문 절은 빈 줄로 나뉜다', () => {
    const md = new MarkdownReportExport(analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.')).render();
    const lines = md.split('\n');
    const separator = lines.findIndex((line) => line.startsWith('| ---'));
    expect(lines[separator + 1]).toMatch(/^\| \d/);
    expect(lines[separator + 2]).toMatch(/^\| \d/);
    const section = lines.findIndex((line) => line.startsWith('## 먼저 고칠 문장'));
    expect(section).toBeGreaterThan(separator);
    expect(lines[section - 1]).toBe('');
    expect(lines[section - 2]).toMatch(/^\|/);
  });

  it('걸린 곳이 없으면 빈 안내 행도 구분선 바로 아래에 붙는다', () => {
    const md = new MarkdownReportExport(analyze('좋은 날이다.')).render();
    const lines = md.split('\n');
    const separator = lines.findIndex((line) => line.startsWith('| ---'));
    expect(lines[separator + 1]).toBe('| - | - | - | 걸린 곳이 없습니다 |');
  });

  it('규칙별 감점과 모두 고친 뒤 점수를 적는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.');
    const md = new MarkdownReportExport(result).render();
    expect(md).toContain('## 규칙별 감점');
    const [top] = ruleScoreImpacts(result);
    expect(md).toContain(
      `- ${top.ruleId} ${top.name}: ${top.count}곳 ${top.points}점 · 모두 고치면 ${top.after.per100}점(${top.after.grade})`,
    );
    expect(md.indexOf('## 반복된 규칙')).toBeLessThan(md.indexOf('## 규칙별 감점'));
  });

  it('걸린 곳이 없으면 규칙별 감점 절을 넣지 않는다', () => {
    const md = new MarkdownReportExport(analyze('좋은 날이다.')).render();
    expect(md).not.toContain('## 규칙별 감점');
  });

  it('무시한 규칙은 규칙별 감점에서 빼고 남은 지적으로 센다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.');
    const ignored = new Set(result.spans.filter((span) => span.ruleId === 'A-3').map(spanKey));
    const md = new MarkdownReportExport(result, null, ignored).render();
    expect(md).toContain('- 걸린 곳: 3개');
    expect(md).toContain('## 규칙별 감점');
    expect(md).toContain('- WEB-079 ~에 있어서: 3곳 6점');
    expect(md).not.toContain('- A-3 ');
  });

  it('무시한 지적을 빼면 보고서 머리에 무시 수와 되살린 점수를 적는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.');
    const ignored = new Set(result.spans.filter((span) => span.ruleId === 'A-3').map(spanKey));
    const md = new MarkdownReportExport(result, null, ignored).render();
    expect(md).toContain(
      `- 무시한 지적: 3곳 뺌 · 모두 되살리면 걸린 곳 ${result.spans.length}개·${result.score.per100}점(${result.score.grade})`,
    );
    expect(md.indexOf('- 무시한 지적:')).toBeGreaterThan(md.indexOf('- 걸린 곳:'));
  });

  it('무시한 지적이 없으면 보고서 머리에 무시 줄을 넣지 않는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.');
    expect(new MarkdownReportExport(result).render()).not.toContain('- 무시한 지적:');
    expect(new MarkdownReportExport(result, null, new Set(['없는 규칙:0'])).render()).not.toContain('- 무시한 지적:');
  });

  it('걸린 지적을 모두 무시해도 보고서 머리에 무시 수와 되살린 점수를 적는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.');
    const ignored = new Set(result.spans.map(spanKey));
    const md = new MarkdownReportExport(result, null, ignored).render();
    expect(md).toContain('- 걸린 곳: 0개');
    expect(md).toContain(
      `- 무시한 지적: ${result.spans.length}곳 뺌 · 모두 되살리면 걸린 곳 ${result.spans.length}개·${result.score.per100}점(${result.score.grade})`,
    );
  });

  it('걸린 지적을 모두 무시하면 규칙별 감점 절도 넣지 않는다', () => {
    const result = analyze('이 문제에 있어 중요하다. 설계에 있어서 핵심이다.');
    const ignored = new Set(result.spans.map(spanKey));
    const md = new MarkdownReportExport(result, null, ignored).render();
    expect(md).toContain('- 걸린 곳: 0개');
    expect(md).not.toContain('## 규칙별 감점');
  });
});
