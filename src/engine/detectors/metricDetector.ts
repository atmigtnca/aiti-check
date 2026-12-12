import type { DocumentWarning } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const CONNECTIVE_COMMA = /[가-힣](?:고|며|지만|면서|아서|어서|는데),/g;
const CONNECTIVE = /[가-힣](?:고|며|지만|면서|아서|어서|는데)(?=[,\s])/g;
const ENDING = /([가-힣]{1,2})[.?!…]*["'”’)]*$/;
const DUTY_ENDING = /(?:야\s?(?:한다|합니다|해(?:요)?)|필요가\s?있(?:다|습니다)|요구된(?:다|습니다))\s*[.?!…]*["'”’)\]]*$/;

export class MetricDetector implements Detector {
  readonly name = 'metric';

  detect(ctx: DetectContext): DetectorOutput {
    const t = ctx.thresholds;
    const sentences = ctx.doc.sentences().map((s) => s.text);
    const warnings: DocumentWarning[] = [];
    if (sentences.length === 0) return { spans: [], warnings };

    const commaRatio = sentences.filter((s) => s.includes(',')).length / sentences.length;
    if (sentences.length >= 4 && commaRatio > t.commaSentenceRatio) {
      warnings.push({ id: 'M-COMMA', name: '쉼표 포함 문장 비율', value: round(commaRatio), message: `쉼표가 든 문장이 ${pct(commaRatio)}입니다.` });
    }

    const text = ctx.doc.text;
    const connectives = text.match(CONNECTIVE)?.length ?? 0;
    const withComma = text.match(CONNECTIVE_COMMA)?.length ?? 0;
    const connRatio = connectives === 0 ? 0 : withComma / connectives;
    if (withComma >= 2 && connRatio > t.connectiveCommaRatio) {
      warnings.push({ id: 'M-CONN-COMMA', name: '연결어미 뒤 쉼표 비율', value: round(connRatio), message: `연결어미 ${connectives}개 중 ${withComma}개 뒤에 쉼표가 있습니다.` });
    }

    let run = 1;
    let maxRun = 1;
    let prev = '';
    for (const s of sentences) {
      const end = ENDING.exec(s)?.[1] ?? '';
      run = end && end === prev ? run + 1 : 1;
      maxRun = Math.max(maxRun, run);
      prev = end;
    }
    if (maxRun >= t.sameEndingRun) {
      warnings.push({ id: 'M-SAME-ENDING', name: '같은 종결어미 연속', value: maxRun, message: `같은 종결어미가 ${maxRun}문장 연속됩니다.` });
    }

    if (sentences.length >= 5) {
      const lens = sentences.map((s) => s.length);
      const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
      const sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / lens.length);
      const cv = mean === 0 ? 0 : sd / mean;
      if (cv < t.lengthUniformityCv) {
        warnings.push({ id: 'M-UNIFORM', name: '문장 길이 균일성', value: round(cv), message: `문장 길이가 고릅니다(변동계수 ${round(cv)}).` });
      }
    }

    const dutyParagraphs = ctx.doc.paragraphs.filter((paragraph) => {
      const last = paragraph.sentences[paragraph.sentences.length - 1];
      return last !== undefined && DUTY_ENDING.test(last.text);
    }).length;
    if (dutyParagraphs >= 2) {
      warnings.push({
        id: 'M-DUTY-ENDING',
        name: '당위로 끝나는 문단',
        value: dutyParagraphs,
        message: `당위로 끝나는 문단이 ${dutyParagraphs}개입니다. 첫 문단만 남기고 나머지는 당위 문장을 문단 앞·중간으로 옮깁니다.`,
      });
    }
    return { spans: [], warnings };
  }
}

const round = (n: number) => Math.round(n * 100) / 100;
const pct = (n: number) => `${Math.round(n * 100)}%`;
