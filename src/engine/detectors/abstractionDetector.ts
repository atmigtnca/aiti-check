import type { DocumentWarning, Genre } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const EVALUATIVE_ROOTS =
  '높|낮추|줄이|늘리|넓히|이끌|만들|제공|가져|좌우|결정|기여|이어|연결|도움|중요|필수|핵심|기반|역할|효과적|효율적|필요|전망|기대|판단|예상|평가|존중|바꾸|향상|개선|강화|확대|마련|구축|창출|확보|유지|실현|달성|의미|가능|성장|발전|해결|극복|촉진|증진|제고|저해|위협';
const EVALUATIVE_ENDING = new RegExp(`(?:${EVALUATIVE_ROOTS})[가-힣]{0,3}(?:니다|다|요)[.!?…]?$`);
const CONCRETE_DETAIL =
  /[0-9]|[A-Za-z]{2,}|"[^"\n]+"|“[^”\n]+”|‘[^’\n]+’|지난|어제|오늘|지난달|지난주|작년|올해|내년|나는|내가|저는|제가|월요일|화요일|수요일|목요일|금요일|토요일|일요일|오전|오후|이번\s?주|다음\s?주|우리\s?(?:팀|회사|집|동네)/;
const CLAIM_GENRES: readonly Genre[] = ['일반', '메일'];
const MIN_SENTENCES = 3;
const MIN_ABSTRACT_SENTENCES = 2;
const MIN_ABSTRACT_RATIO = 0.5;

export class AbstractAssertionDetector implements Detector {
  readonly name = 'abstract-assertion';

  detect(ctx: DetectContext): DetectorOutput {
    const warnings: DocumentWarning[] = [];
    if (!CLAIM_GENRES.includes(ctx.genre)) return { spans: [], warnings };
    const sentences = ctx.doc.proseSentences().map((sentence) => sentence.visible);
    if (sentences.length < MIN_SENTENCES) return { spans: [], warnings };
    const abstract = sentences.filter(
      (sentence) => EVALUATIVE_ENDING.test(sentence.replace(/\s+/g, '')) && !CONCRETE_DETAIL.test(sentence),
    ).length;
    if (abstract < MIN_ABSTRACT_SENTENCES || abstract / sentences.length < MIN_ABSTRACT_RATIO) return { spans: [], warnings };
    warnings.push({
      id: 'M-ABSTRACT-ASSERTION',
      name: '구체적 근거 없는 단언',
      value: abstract,
      message: `숫자·고유명사·인용 없이 평가로만 끝나는 문장이 ${sentences.length}문장 중 ${abstract}문장입니다.`,
    });
    return { spans: [], warnings };
  }
}
