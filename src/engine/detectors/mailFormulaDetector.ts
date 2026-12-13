import { describeSentenceNumbers, sentenceRangeOf } from '../sentenceRange';
import type { DocumentWarning } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const FORMULA_SENTENCES: readonly RegExp[] = [
  /^(?:안녕하세요|안녕하십니까|반갑습니다)[,.]?\s?(?:담당자님|관계자|고객님|여러분|팀장님|책임자님)?\s*[.!]?$/,
  /^(?:감사합니다|감사드립니다|고맙습니다|죄송합니다)\s*[.!]?$/,
  /^[^.!?\n]{0,12}(?:감사|고맙|죄송)드립니다\s*[.!]?$/,
  /^[^.!?\n]{0,12}(?:감사합니다|고맙습니다|죄송합니다)\s*[.!]?$/,
  /^(?:확인|검토|회신|참고|답변|협조|양해|의견)[^.!?\n]{0,12}(?:부탁드립니다|부탁드리겠습니다|부탁드려요)\s*[.!]?$/,
  /^(?:좋은|편안한|즐거운)\s?(?:하루|저녁|주말)[^.!?\n]*[.!]?$/,
  /^(?:귀사|귀하)의?\s?[^.!?\n]{0,16}(?:발전|건승)[^.!?\n]*[.!]?$/,
  /^바쁘신\s?[^.!?\n]*[.!]?$/,
  /^너그러운\s?양해[^.!?\n]*[.!]?$/,
  /^(?:아래와 같이|다음과 같이)\s?[^.!?\n]{0,12}(?:안내|공유|전달|공지)(?:드립니다|합니다)\s*[.!]?$/,
];

const CONCRETE_ANCHOR = /\d|[A-Za-z]{2,}|(?:월|화|수|목|금|토|일)요일/;

const MIN_SENTENCES = 4;
const MIN_FORMULA_SENTENCES = 2;
const FORMULA_SENTENCE_RATIO = 0.4;

export class MailFormulaDetector implements Detector {
  readonly name = 'mail-formula';

  detect(ctx: DetectContext): DetectorOutput {
    if (ctx.genre !== '메일') return { spans: [], warnings: [] };
    const sentences = ctx.doc.proseSentences();
    if (sentences.length < MIN_SENTENCES) return { spans: [], warnings: [] };
    if (CONCRETE_ANCHOR.test(ctx.doc.prose())) return { spans: [], warnings: [] };

    const formulas = sentences.flatMap((sentence, index) =>
      FORMULA_SENTENCES.some((pattern) => pattern.test(sentence.visible.trim())) ? [index + 1] : [],
    );
    if (formulas.length < MIN_FORMULA_SENTENCES) return { spans: [], warnings: [] };
    if (formulas.length / sentences.length < FORMULA_SENTENCE_RATIO) return { spans: [], warnings: [] };

    const warnings: DocumentWarning[] = [
      {
        id: 'M-MAIL-FORMULA',
        name: '형식만 남은 메일 문장',
        value: formulas.length,
        message: `인사·감사·요청만 하고 내용을 담지 않은 문장이 ${formulas.length}개입니다. 걸린 문장: ${describeSentenceNumbers(formulas)}.`,
        sentenceRange: sentenceRangeOf(formulas),
      },
    ];
    return { spans: [], warnings };
  }
}
