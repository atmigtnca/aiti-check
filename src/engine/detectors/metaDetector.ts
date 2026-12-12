import type { DocumentWarning } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const OPENER =
  /(?:오늘은|이번\s?(?:글|포스팅|시간)에서는|본\s?(?:글|포스팅)에서는|지금부터)[^.!?\n]{0,60}?(?:알아보겠|살펴보겠|정리해\s?보겠|이야기해\s?보겠|소개해\s?보겠|알아보도록\s?하겠|살펴보도록\s?하겠|정리해\s?보도록\s?하겠)/;
const CLOSER =
  /지금까지[^.!?\n]{0,60}?(?:알아보았|살펴보았|정리해\s?보았|이야기해\s?보았|소개해\s?보았|알아봤|살펴봤)|여러분의?\s?(?:생각|의견)(?:은|이)?\s?(?:어떠(?:신가요|세요|십니까)|궁금하)|댓글로\s?(?:알려|남겨)\s?(?:주세요|주시면|주시기)/;

export class MetaDiscourseDetector implements Detector {
  readonly name = 'meta-discourse';

  detect(ctx: DetectContext): DetectorOutput {
    const paragraphs = ctx.doc.paragraphs;
    if (paragraphs.length === 0) return { spans: [], warnings: [] };

    const warnings: DocumentWarning[] = [];
    const first = paragraphs.find((paragraph) => paragraph.sentences.some((sentence) => sentence.visible !== ''));
    const last = [...paragraphs].reverse().find((paragraph) => paragraph.sentences.some((sentence) => sentence.visible !== ''));
    const openers = first ? first.sentences.filter((sentence) => OPENER.test(sentence.visible)).length : 0;
    if (openers > 0) {
      warnings.push({
        id: 'M-META-OPEN',
        name: '글 도입 인사말·예고',
        value: openers,
        message: `도입 인사말이나 예고가 ${openers}문장 있습니다. "오늘은 ~ 알아보겠습니다" 같은 문장을 지우고 첫 내용부터 시작합니다.`,
      });
    }

    const closing = last ? last.sentences.filter((sentence) => sentence.visible !== '').slice(-2) : [];
    const closers = closing.filter((sentence) => CLOSER.test(sentence.visible)).length;
    if (closers > 0) {
      warnings.push({
        id: 'M-META-CLOSE',
        name: '글 마무리 인사·댓글 부탁',
        value: closers,
        message: `마무리 인사나 댓글 부탁이 ${closers}문장 있습니다. "지금까지 ~ 알아보았습니다" 같은 문장을 지우고 마지막 내용 문장으로 끝냅니다.`,
      });
    }

    return { spans: [], warnings };
  }
}
