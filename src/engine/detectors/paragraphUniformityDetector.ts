import { WEIGHTS } from '../score';
import type { Span } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const PARAGRAPH_UNIFORM_MIN_PARAGRAPHS = 3;
const PARAGRAPH_UNIFORM_MAX_CV = 0.5;
const PARAGRAPH_UNIFORM_PRESCRIPTION =
  '문단마다 분량을 다르게 합니다. 짧은 문단과 긴 문단을 섞으면 기계적으로 고른 리듬이 풀립니다.';

export class ParagraphUniformityDetector implements Detector {
  readonly name = 'paragraph-uniformity';

  detect(ctx: DetectContext): DetectorOutput {
    const spans: Span[] = [];
    const paragraphs = ctx.doc.paragraphs
      .map((paragraph) => paragraph.sentences.filter((sentence) => sentence.visible !== ''))
      .filter((sentences) => sentences.length > 0)
      .map((sentences) => ({ sentences, length: sentences.reduce((sum, s) => sum + s.visible.length, 0) }));
    if (paragraphs.length < PARAGRAPH_UNIFORM_MIN_PARAGRAPHS) return { spans, warnings: [] };
    const mean = paragraphs.reduce((sum, p) => sum + p.length, 0) / paragraphs.length;
    if (mean === 0) return { spans, warnings: [] };
    const sd = Math.sqrt(paragraphs.reduce((sum, p) => sum + (p.length - mean) ** 2, 0) / paragraphs.length);
    if (sd / mean >= PARAGRAPH_UNIFORM_MAX_CV) return { spans, warnings: [] };
    const byLength = [...paragraphs].sort((a, b) => a.length - b.length);
    const median = byLength[Math.floor(byLength.length / 2)];
    const sentenceMean = median.sentences.reduce((sum, s) => sum + s.visible.length, 0) / median.sentences.length;
    const representative = median.sentences.reduce((best, sentence) =>
      Math.abs(sentence.visible.length - sentenceMean) < Math.abs(best.visible.length - sentenceMean) ? sentence : best,
    );
    let start = representative.start;
    let end = representative.end;
    while (start < end && /\s/.test(ctx.doc.text[start] ?? '')) start += 1;
    while (end > start && /\s/.test(ctx.doc.text[end - 1] ?? '')) end -= 1;
    if (end > start) {
      spans.push({
        ruleId: 'M-PARA-UNIFORM',
        source: 'pattern',
        name: '문단 길이 균일성',
        start,
        end,
        text: ctx.doc.text.slice(start, end),
        severity: 'S1',
        weight: WEIGHTS.S1,
        prescription: PARAGRAPH_UNIFORM_PRESCRIPTION,
      });
    }
    return { spans, warnings: [] };
  }
}
