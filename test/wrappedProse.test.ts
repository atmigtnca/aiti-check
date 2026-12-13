import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { AI_PROSE, HUMAN_MAIL_PROSE, HUMAN_PROSE } from './qualityCorpus';

const SAMPLES = [...HUMAN_PROSE, ...HUMAN_MAIL_PROSE, ...AI_PROSE];

function wrapAtWords(text: string, width: number): string {
  const lines: string[] = [];
  let line = '';
  for (const word of text.replace(/\s+/g, ' ').trim().split(' ')) {
    if (line === '') line = word;
    else if (line.length + 1 + word.length <= width) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines.join('\n');
}

const total = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0);

describe('붙여넣은 글의 접힌 줄바꿈', () => {
  it('사람 글과 AI 글을 40자에서 접어도 문장 수가 늘지 않는다', () => {
    const plain = SAMPLES.map((text) => analyze(text));
    const wrapped = SAMPLES.map((text) => analyze(wrapAtWords(text, 40)));
    expect(total(wrapped.map((result) => result.doc.sentences().length))).toBe(total(plain.map((result) => result.doc.sentences().length)));
  });

  it('접어도 점수·지적·문서 경고가 그대로다', () => {
    const plain = SAMPLES.map((text) => analyze(text));
    const wrapped = SAMPLES.map((text) => analyze(wrapAtWords(text, 40)));
    expect(wrapped.map((result) => result.score)).toEqual(plain.map((result) => result.score));
    expect(wrapped.map((result) => result.spans.map((span) => `${span.ruleId}:${span.text}`))).toEqual(
      plain.map((result) => result.spans.map((span) => `${span.ruleId}:${span.text}`)),
    );
    expect(wrapped.map((result) => result.warnings.map((warning) => warning.id))).toEqual(plain.map((result) => result.warnings.map((warning) => warning.id)));
  });

  it('긴 사람 산문 한 편을 30자로 접어도 한 문장이다', () => {
    const paragraph = HUMAN_PROSE.find((text) => text.length > 120) ?? HUMAN_PROSE[0];
    const wrapped = analyze(wrapAtWords(paragraph, 30));
    expect(wrapped.doc.proseSentences()).toHaveLength(analyze(paragraph).doc.proseSentences().length);
    expect(wrapped.doc.proseSentences().every((sentence) => !sentence.text.includes('\n'))).toBe(true);
  });
});
