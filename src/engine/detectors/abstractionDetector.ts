import { describeSentenceNumbers, sentenceRangeOf } from '../sentenceRange';
import type { DocumentWarning, Genre } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const FUSED_CLAIM_STEMS = '높인|넓힌|줄인|만든|이끈|낮춘|늘인';
const EVALUATIVE_ROOTS = `높|낮추|줄이|늘리|넓히|이끌|이끕|만들|만듭|제공|가져|좌우|결정|기여|이어|연결|도움|중요|필수|핵심|기반|역할|효과적|효율적|필요|전망|기대|판단|예상|평가|존중|바꾸|향상|개선|강화|확대|마련|구축|창출|확보|유지|실현|달성|의미|가능|성장|발전|해결|극복|촉진|증진|제고|저해|위협|${FUSED_CLAIM_STEMS}`;
const EVALUATIVE_ENDING = new RegExp(`(?:${EVALUATIVE_ROOTS})[가-힣]{0,3}(?:니다|다|요)[.!?…]?$`);
const CONCRETE_DETAIL =
  /[0-9]|[A-Za-z]{2,}|"[^"\n]+"|“[^”\n]+”|‘[^’\n]+’|지난|어제|오늘|지난달|지난주|작년|올해|내년|나는|내가|저는|제가|월요일|화요일|수요일|목요일|금요일|토요일|일요일|오전|오후|이번\s?주|다음\s?주|우리\s?(?:팀|회사|집|동네)/;
const GENERIC_VALUE =
  /(?:성장|발전|변화|선택|결과|시작|노력|습관|신뢰|소통|균형|시각|경험|태도|마음|삶|성과|혁신|경쟁력|중요성|본질|기반|과정|방향|의미|가치|원칙|기준|목표|답|비결|열쇠|힘|자세|관점|행동|실천|관계|문화|환경|기술|교육|정책|기업|조직|사회|시장|미래|현실|문제|과제|전략|방법|효과|역할|요소|핵심|능력|역량|자산|조건|참여|확대|구축|체계|운영|관리|지원|활용|기대|전망|개선|강화|평가|분석|연구|사업|서비스|시스템|프로세스|데이터|정보|지식|가능성|시사점|함의|의의|기여|중요|방안|대안|해결|욕구|수요|산업|경제|지역|주민|시민|사용자|고객|구성원|리더|필요|고려|반영)/;
const GENERIC_PREDICATE = new RegExp(
  `(?:만들|만듭|시작|결정|이어|높이|높입|넓히|넓힙|넓혀|줄이|줄입|늘리|늘립|이끌|이끕|좌우|달려|필요하|필요가|중요하|핵심이|기본이|기반이|답이|비결이|열쇠가|힘이|조건이|필수|의미하|증명하|보여\\s?주|말해\\s?주|요구되|요구하|기여하|도움을|역할을|영향을|판단된|예상된|전망된|기대되|기대된|기대될|기대하|시사하|제시하|탐구하|고려하|고려할|검토할|반영하|구축하|확대하|제공하|활용하|강화하|개선하|확보하|달성하|유지하|실현하|마련하|모색하|추진하|도모하|제고하|향상시키|향상하|활성화하|활성화되|촉진하|증진하|가능하|되어야|해야|이다|입니다|${FUSED_CLAIM_STEMS})`,
);
const BENEFIT_PREDICATE = /(?:도모|제고|향상|활성|촉진|증진|기여|기대|개선|실현|달성|구축|확대|강화|해결|극복|이끌|이끕|이끈|만들|만듭|만든|높인|줄인|발전시키|성장시키)/;
const DEFINITION_COMPLEMENT_ENDING =
  /(?:열쇠|비결|원동력|기반|출발점|관건|해답|필수\s?요소|핵심\s?요소|중요한\s?요소|시작|답)(?:이|가)?\s*(?:입니다|이다|됩니다|예요|이에요)\.?$/;
const DEFINITION_SUBJECT =
  /(?:혁신|창의성|신뢰|협력|소통|변화|성장|데이터|기술|교육|리더십|꾸준함|성공|행복|건강|인생|삶|사회|미래|조직|기업|문화|환경|정책|전략|방법|노력|습관|태도|마음|경험|학습|독서|운동|정직|성실|인내|열정|용기|희망|사랑|우정|자유|평화|안전|품질|생산성|효율|가치|의미|본질|경쟁력|역량|능력|지식|정보|시스템|서비스|산업|경제|시민|고객|구성원)/;
const DISCOURSE_PREFIX = /^(?:한마디로\s+(?:말씀드리면\s+)?|결국\s+|무엇보다(?:도)?\s+|다시\s?말해\s+|솔직히(?:\s+말하면)?\s+|사실\s+|즉\s+|곧\s+|또한\s+|그리고\s+|나아가\s+|더불어\s+)/;
const SPECIFIC_SUBJECT_START = /^(?:그|이|저|제|우리|해당)\s+/;
const PAST_ENDING = /(?:았다|었다|였다|했다|났다|갔다|왔다|냈다|켰다|렸다|줬다|췄다)[.!?…]?$/;
const DECLARATIVE_ENDING = /[다요][.!?…]?$/;

const GENERAL_GENRES: readonly Genre[] = ['일반', '메일'];
const REPORT_GENRES: readonly Genre[] = ['보고서', '논문'];
const MIN_SENTENCES = 3;
const MIN_ABSTRACT_SENTENCES = 2;
const MIN_ABSTRACT_RATIO = 0.4;
const REPORT_MIN_SENTENCES = 3;
const REPORT_MIN_MAXIMS = 3;
const REPORT_MIN_RATIO = 0.5;
const REPORT_PAIR_SENTENCES = 2;
const SHORT_TEXT_MAX_SENTENCES = 2;

const plainClaimForm = (sentence: string): string =>
  sentence.replace(/합니다/g, '하다').replace(/됩니다/g, '되다').replace(/입니다/g, '이다').replace(/한다/g, '하다');

function isMaxim(sentence: string): boolean {
  const trimmed = sentence.trim();
  if (!DECLARATIVE_ENDING.test(trimmed) || PAST_ENDING.test(trimmed)) return false;
  return GENERIC_VALUE.test(trimmed) && GENERIC_PREDICATE.test(plainClaimForm(trimmed)) && !CONCRETE_DETAIL.test(trimmed);
}

function definitionSubject(sentence: string): string {
  let rest = sentence.trim();
  while (DISCOURSE_PREFIX.test(rest)) rest = rest.replace(DISCOURSE_PREFIX, '');
  const match = rest.match(/^(.+?)(?:은|는|이|가)(?:\s|$)/);
  return match ? match[1] : '';
}

function isAbstractDefinition(sentence: string): boolean {
  const trimmed = sentence.trim();
  if (!DECLARATIVE_ENDING.test(trimmed) || PAST_ENDING.test(trimmed)) return false;
  if (CONCRETE_DETAIL.test(trimmed)) return false;
  if (!DEFINITION_COMPLEMENT_ENDING.test(trimmed)) return false;
  const subject = definitionSubject(trimmed);
  if (!subject || SPECIFIC_SUBJECT_START.test(subject)) return false;
  return DEFINITION_SUBJECT.test(subject);
}

function countsAsUnsupportedClaim(sentence: string): boolean {
  const compact = sentence.replace(/\s+/g, '');
  if (CONCRETE_DETAIL.test(sentence)) return false;
  return EVALUATIVE_ENDING.test(compact) || isMaxim(sentence);
}

export class AbstractAssertionDetector implements Detector {
  readonly name = 'abstract-assertion';

  detect(ctx: DetectContext): DetectorOutput {
    const warnings: DocumentWarning[] = [];
    const sentences = ctx.doc.proseSentences();
    if (sentences.length >= 1 && sentences.length <= SHORT_TEXT_MAX_SENTENCES) {
      const definitions = sentences.flatMap((sentence, index) => (isAbstractDefinition(sentence.visible) ? [index + 1] : []));
      if (definitions.length === sentences.length) {
        warnings.push({
          id: 'M-ABSTRACT-ASSERTION',
          name: '구체적 근거 없는 단언',
          value: definitions.length,
          message: `수치·고유명사·인용 없이 은유나 정의로만 끝나는 문장이 ${sentences.length}문장 중 ${definitions.length}문장입니다. 걸린 문장: ${describeSentenceNumbers(definitions)}.`,
          sentenceRange: sentenceRangeOf(definitions),
        });
        return { spans: [], warnings };
      }
    }
    if (GENERAL_GENRES.includes(ctx.genre)) {
      if (sentences.length < MIN_SENTENCES) return { spans: [], warnings };
      const abstract = sentences.flatMap((sentence, index) => (countsAsUnsupportedClaim(sentence.visible) ? [index + 1] : []));
      if (abstract.length < MIN_ABSTRACT_SENTENCES || abstract.length / sentences.length < MIN_ABSTRACT_RATIO) return { spans: [], warnings };
      warnings.push({
        id: 'M-ABSTRACT-ASSERTION',
        name: '구체적 근거 없는 단언',
        value: abstract.length,
        message: `숫자·고유명사·인용 없이 평가나 일반론으로 끝나는 문장이 ${sentences.length}문장 중 ${abstract.length}문장입니다. 걸린 문장: ${describeSentenceNumbers(abstract)}.`,
        sentenceRange: sentenceRangeOf(abstract),
      });
      return { spans: [], warnings };
    }
    if (!REPORT_GENRES.includes(ctx.genre)) return { spans: [], warnings };
    if (sentences.length === REPORT_PAIR_SENTENCES) {
      const pairs = sentences.flatMap((sentence, index) =>
        isMaxim(sentence.visible) && BENEFIT_PREDICATE.test(sentence.visible) ? [index + 1] : [],
      );
      if (pairs.length !== sentences.length) return { spans: [], warnings };
      warnings.push({
        id: 'M-ABSTRACT-ASSERTION',
        name: '구체적 근거 없는 단언',
        value: pairs.length,
        message: `수치·고유명사·인용 없이 일반론으로 끝나는 문장이 ${sentences.length}문장 중 ${pairs.length}문장입니다. 걸린 문장: ${describeSentenceNumbers(pairs)}.`,
        sentenceRange: sentenceRangeOf(pairs),
      });
      return { spans: [], warnings };
    }
    if (sentences.length < REPORT_MIN_SENTENCES) return { spans: [], warnings };
    const maxims = sentences.flatMap((sentence, index) => (isMaxim(sentence.visible) ? [index + 1] : []));
    if (maxims.length < REPORT_MIN_MAXIMS || maxims.length / sentences.length < REPORT_MIN_RATIO) return { spans: [], warnings };
    warnings.push({
      id: 'M-ABSTRACT-ASSERTION',
      name: '구체적 근거 없는 단언',
      value: maxims.length,
      message: `수치·고유명사·인용 없이 일반론으로 끝나는 문장이 ${sentences.length}문장 중 ${maxims.length}문장입니다. 걸린 문장: ${describeSentenceNumbers(maxims)}.`,
      sentenceRange: sentenceRangeOf(maxims),
    });
    return { spans: [], warnings };
  }
}
