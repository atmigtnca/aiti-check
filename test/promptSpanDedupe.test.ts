import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { distinctSpans } from '../src/engine/overlaps';
import { hitDigest } from '../src/prompt/hitDigest';
import { fixItemsFrom } from '../src/prompt/promptBuilder';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { AI_BLOG_PROSE, AI_BULLET_PROSE, AI_FORMULA_PROSE, AI_HEDGE_PROSE, AI_PROSE, HUMAN_PROSE } from './qualityCorpus';

const OVERLAP_TEXT = '이번 개편은 전략적 함의가 크다. 기술적 안정성과 구조적 변화를 뜻한다.';
const SAME_RULE_TEXT = '그는 책을 읽고, 글을 쓰고, 그림을 그리고, 요리를 한다.';

describe('프롬프트 고칠 곳의 겹친 지적', () => {
  it('한 구간에 두 규칙이 걸리면 항목 하나에 두 규칙 이름과 처방을 함께 둔다', () => {
    const item = fixItemsFrom(analyze(OVERLAP_TEXT)).find((i) => i.expression === '전략적 함의가');
    expect(item?.ruleName).toBe('F-5 "~적 N" 복합 추상어 연쇄 · E-6 추상 수식어 "혁신적인/지속가능한"');
    expect(item?.prescriptions).toHaveLength(2);
    expect(item?.points).toBe(2);
  });

  it('복사문은 겹친 구간을 한 줄로 적는다', () => {
    const lines = hitDigest(analyze(OVERLAP_TEXT))
      .split('\n')
      .filter((line) => line.startsWith('  - ') && line.includes('전략적 함의가'));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('F-5');
    expect(lines[0]).toContain('E-6');
  });

  it('같은 규칙이 한 문장에 여러 곳 걸리면 위치마다 따로 적는다', () => {
    const expressions = fixItemsFrom(analyze(SAME_RULE_TEXT))
      .filter((item) => item.sentence === 1 && item.ruleId === 'C-11')
      .map((item) => item.expression);
    expect(expressions).toEqual(['읽고,', '쓰고,', '리고,']);
  });

  it('규칙 요약은 겹친 항목의 처방을 한 번씩만 적는다', () => {
    const prompt = rewritePrompt(analyze(OVERLAP_TEXT));
    expect(prompt.match(/"-적"을 떼어/g)).toHaveLength(1);
    expect(prompt.match(/"혁신적인", "다각적인"/g)).toHaveLength(1);
  });
});

describe('프롬프트가 말하는 감점', () => {
  const corpus = [...AI_PROSE, ...AI_BLOG_PROSE, ...AI_BULLET_PROSE, ...AI_FORMULA_PROSE, ...AI_HEDGE_PROSE, ...HUMAN_PROSE];

  it('고칠 곳 감점 합이 점수 상세의 감점 합과 같다', () => {
    for (const text of corpus) {
      const result = analyze(text);
      const items = fixItemsFrom(result);
      const itemPoints = items.reduce((sum, item) => sum + item.points, 0);
      const scorePoints = distinctSpans(result.spans).reduce((sum, span) => sum + span.weight, 0);
      expect(itemPoints, text.slice(0, 24)).toBe(scorePoints);
      if (itemPoints > 0) expect(rewritePrompt(result)).toContain(`감점 ${itemPoints}점`);
    }
  });

  it('걸린 곳을 모두 무시하면 고칠 항목이 비고 감점도 사라진다', () => {
    const result = analyze(OVERLAP_TEXT);
    const ignored = new Set(result.spans.map((span) => `${span.ruleId}:${span.start}:${span.end}`));
    expect(fixItemsFrom(result, ignored)).toHaveLength(0);
  });

  it('감점이 0이면 프롬프트에 감점 점수를 적지 않는다', () => {
    const prompt = rewritePrompt(analyze('오늘은 비가 온다. 바람도 분다.'));
    expect(prompt).toContain('문장별로 표시된 곳이 없습니다.');
    expect(prompt).not.toContain('감점 0점');
  });
});
