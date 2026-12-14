import { describeSentenceNumbers, sentenceRangeOf } from '../sentenceRange';
import type { DocumentWarning } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const FORMULA_SENTENCES: readonly RegExp[] = [
  /^(?:안녕하세요|안녕하십니까|반갑습니다)[,.]?\s?(?:담당자\s?님|고객\s?님|팀장\s?님|책임자\s?님|관계자(?:\s?여러분)?|여러분|[가-힣]{1,6}\s?님)?\s*[.!]?$/,
  /^[^.!?\n]{0,20}(?:감사|고맙|죄송)(?:합니다|드립니다|하겠습니다|드리겠습니다)\s*[.!]?$/,
  /^[^.!?\n]{0,16}(?:확인|검토|회신|참고|답변|협조|양해|의견)[^.!?\n]{0,12}(?:부탁드립니다|부탁드리겠습니다|부탁드려요)\s*[.!]?$/,
  /^(?:검토|확인|회신|답변|참고)(?:하여|해|하시고|후)?[^.!?\n]{0,12}(?:드리겠습니다|드립니다|바랍니다)\s*[.!]?$/,
  /^[^.!?\n]{0,14}(?:회신|답변|확인|검토)[^.!?\n]{0,10}(?:해\s?주시기\s?바랍니다|해\s?주세요)\s*[.!]?$/,
  /^[^.!?\n]{0,24}(?:문의|연락)\s?(?:해\s?주세요|해\s?주십시오|주세요|해\s?주시기\s?바랍니다|바랍니다)\s*[.!]?$/,
  /^(?:늘\s?|항상\s?)?(?:건강하시고\s?)?(?:행복한|좋은|편안한|평안한|즐거운)\s?(?:하루|저녁|주말)[^.!?\n]*[.!]?$/,
  /^[^.!?\n]{0,10}건강하시(?:길|기|기를|고)\s?[^.!?\n]{0,16}(?:바랍니다|기원합니다)\s*[.!]?$/,
  /^(?:귀사|귀하)의?\s?[^.!?\n]{0,16}(?:발전|건승)[^.!?\n]*[.!]?$/,
  /^바쁘신\s?[^.!?\n]*[.!]?$/,
  /^너그러운\s?양해[^.!?\n]*[.!]?$/,
  /^(?:(?:아래와\s?같이|다음과\s?같이)\s?)?[^.!?\n]{0,14}(?:안내(?:\s?말씀)?|공유|전달|공지)(?:드립니다|합니다|하겠습니다)\s*[.!]?$/,
  /^(?:새해|설날|추석|명절|복)[^.!?\n]{0,18}(?:복\s?많이\s?받으십시오|많이\s?받으십시오|복\s?많이\s?받으세요|많이\s?받으세요|복\s?많이\s?받으시길\s?바랍니다|잘\s?보내십시오|잘\s?보내세요|인사드립니다)\s*[.!]?$/,
  /^[^.!?\n]{0,12}댁내\s?[^.!?\n]{0,14}(?:평안|안녕|건강)[^.!?\n]{0,10}(?:바랍니다|기원합니다)\s*[.!]?$/,
  /^[^.!?\n]{0,16}건강\s?유의하시(?:기|길)\s?바랍니다\s*[.!]?$/,
  /^(?:무더운|더운|추운|쌀쌀한|더위|한파)[^.!?\n]{0,20}(?:건강|유의)[^.!?\n]{0,12}(?:유의하세요|유의하시기\s?바랍니다|유의하시길\s?바랍니다)\s*[.!]?$/,
];

const CONCRETE_ANCHOR = /\d|[A-Za-z]{2,}|(?:월|화|수|목|금|토|일)요일/;

const DATE_PHRASES =
  /(?:\d{1,4}년\s?)?\d{1,2}월\s?\d{1,2}일(?:까지|에|로|은|는|이|가|부터)?\s?|\d{1,2}월(?:까지|에|로)?\s?|\d{1,2}일(?:까지|에)?\s?|\d{1,2}:\d{2}(?:까지|에)?\s?|\d{1,2}시(?:까지|에|로)?\s?(?:\d{1,2}분(?:까지|에)?\s?)?|(?:월|화|수|목|금|토|일)요일(?:까지|에|로|부터)?\s?|(?:내일|모레|오늘)(?:까지|에|로|부터)?\s?/g;

const DELIVERY_VERB = /첨부|보내드립니다|공유드립니다|전달드립니다|올려드립니다/;

const MIN_SENTENCES = 4;
const MIN_FORMULA_SENTENCES = 2;
const FORMULA_SENTENCE_RATIO = 0.4;
const ANCHORED_FORMULA_RATIO = 0.5;
const MAX_PLAIN_CONTENT_SENTENCES = 1;

const stripDatePhrases = (visible: string): string =>
  visible.replace(DATE_PHRASES, '').replace(/^\s*(?:까지|에|로|부터)\s+/, '').replace(/\s+/g, ' ').trim();

const isFormulaSentence = (visible: string): boolean =>
  FORMULA_SENTENCES.some((pattern) => pattern.test(visible)) ||
  FORMULA_SENTENCES.some((pattern) => pattern.test(stripDatePhrases(visible)));

export class MailFormulaDetector implements Detector {
  readonly name = 'mail-formula';

  detect(ctx: DetectContext): DetectorOutput {
    if (ctx.genre !== '메일') return { spans: [], warnings: [] };
    const sentences = ctx.doc.proseSentences();
    if (sentences.length < MIN_SENTENCES) return { spans: [], warnings: [] };

    const infos = sentences.map((sentence, index) => {
      const visible = sentence.visible.trim();
      return { index: index + 1, visible, formula: isFormulaSentence(visible) };
    });
    const formulas = infos.filter((info) => info.formula).map((info) => info.index);
    if (formulas.length < MIN_FORMULA_SENTENCES) return { spans: [], warnings: [] };
    if (infos.some((info) => !info.formula && CONCRETE_ANCHOR.test(info.visible))) return { spans: [], warnings: [] };

    if (infos.some((info) => info.formula && CONCRETE_ANCHOR.test(info.visible))) {
      if (formulas.length / sentences.length < ANCHORED_FORMULA_RATIO) return { spans: [], warnings: [] };
      const plain = infos.filter((info) => !info.formula);
      if (plain.length > MAX_PLAIN_CONTENT_SENTENCES) return { spans: [], warnings: [] };
      if (plain.some((info) => DELIVERY_VERB.test(info.visible))) return { spans: [], warnings: [] };
    } else if (formulas.length / sentences.length < FORMULA_SENTENCE_RATIO) {
      return { spans: [], warnings: [] };
    }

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
