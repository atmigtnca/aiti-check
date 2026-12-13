import type { DocumentWarning } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const FIRST_MARKER = /^(?:먼저|우선|첫째(?:로)?|처음에)(?:은|는|도)?(?:\s|[,.:)]|$)/;
const NEXT_MARKER =
  /^(?:다음으로|그\s?다음으로|이어서|다음은|다음(?=,)|두\s?번째로|세\s?번째로|네\s?번째로|둘째(?:로)?|셋째(?:로)?|넷째(?:로)?)(?:은|는|도)?(?:\s|[,.:)]|$)/;
const LAST_MARKER = /^(?:마지막으로|끝으로|마지막은|마지막에)(?:은|는|도)?(?:\s|[,.:)]|$)/;
const MARKER_GROUPS = [FIRST_MARKER, NEXT_MARKER, LAST_MARKER] as const;

export class SequenceMarkerDetector implements Detector {
  readonly name = 'sequence-marker';

  detect(ctx: DetectContext): DetectorOutput {
    const sentences = ctx.doc.proseSentences().map((sentence) => sentence.visible.trimStart());
    const [first, next, last] = MARKER_GROUPS.map((pattern) =>
      sentences.findIndex((sentence) => pattern.test(sentence)),
    );
    const markedCount = sentences.filter((sentence) => MARKER_GROUPS.some((pattern) => pattern.test(sentence))).length;
    const warnings: DocumentWarning[] = [];
    if (first >= 0 && next > first && last > next && markedCount >= 3) {
      warnings.push({
        id: 'M-SEQUENCE',
        name: '순서 표지 열거',
        value: markedCount,
        message: `문장 ${markedCount}개가 "먼저", "다음으로", "마지막으로" 같은 순서 표지로 시작합니다.`,
      });
    }
    return { spans: [], warnings };
  }
}
