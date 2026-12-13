import { WEIGHTS } from '../score';
import type { Span } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const SECOND_THIS_OPENER = /^이번\s+\S+/;
const SECOND_THIS_PRESCRIPTION =
  "두 번째 문장을 '이번'으로 시작해 첫 문장의 알림을 되받지 않습니다. 개정·행사처럼 구체적인 명칭을 주어로 쓰거나 앞 문장과 합칩니다.";

export class ReportSecondThisDetector implements Detector {
  readonly name = 'report-second-this';

  detect(ctx: DetectContext): DetectorOutput {
    const spans: Span[] = [];
    if (ctx.genre !== '보고서') return { spans, warnings: [] };
    const second = ctx.doc.proseSentences()[1];
    if (second !== undefined && SECOND_THIS_OPENER.test(second.visible)) {
      let start = second.start;
      while (start < second.end && /\s/.test(ctx.doc.text[start] ?? '')) start += 1;
      const end = start + (ctx.doc.text.slice(start, second.end).match(SECOND_THIS_OPENER)?.[0].length ?? 0);
      spans.push({
        ruleId: 'M-SECOND-OPEN',
        source: 'pattern',
        name: '두 번째 문장 이번 시작',
        start,
        end,
        text: ctx.doc.text.slice(start, end),
        severity: 'S2',
        weight: WEIGHTS.S2,
        prescription: SECOND_THIS_PRESCRIPTION,
      });
    }
    return { spans, warnings: [] };
  }
}
