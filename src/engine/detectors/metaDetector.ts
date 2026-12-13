import { describeSentenceNumbers, sentenceRangeOf } from '../sentenceRange';
import type { DocumentWarning } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const OPENER_FORMULAS: readonly RegExp[] = [
  /(?:오늘은|오늘\s|이번\s?(?:글|포스팅|시간|편)에서는|이번\s?(?:시간|편)에는|이\s?(?:시간|편)에는|본\s?(?:글|포스팅|보고서|리포트)에서는|이\s?(?:글|보고서|리포트)에서는|지금부터)[^.!?\n]{0,60}?(?:알아보겠|살펴보겠|정리해\s?보겠|이야기해\s?보겠|소개해\s?보겠|다뤄\s?보겠|시작해\s?보겠|시작하겠|알아보도록\s?하겠|살펴보도록\s?하겠|정리해\s?보도록\s?하겠|알아볼까|살펴볼까|짚어\s?볼까|이야기해\s?보려고|소개해\s?드리겠|정리해\s?봤|살펴봤|(?:알아보고자|살펴보고자|정리하고자|다루고자|분석하고자|논의하고자|고찰하고자|소개하고자|제시하고자)\s?(?:한다|합니다))/,
  /(?:함께|같이)\s?(?:알아볼까요|살펴볼까요|이야기해\s?볼까요|짚어\s?볼까요)/,
  /^(?:안녕하세요|반갑습니다)[,!]?\s*(?:여러분|독자|구독자)/,
  /에\s대해[^.!?\n]{0,40}?(?:알아보겠|살펴보겠|정리해\s?보겠|이야기해\s?보겠|소개해\s?보겠|다뤄\s?보겠|시작해\s?보겠)/,
];

const CLOSER_FORMULAS: readonly RegExp[] = [
  /지금까지[^.!?\n]{0,60}?(?:알아보았|살펴보았|정리해\s?보았|이야기해\s?보았|소개해\s?보았|알아봤|살펴봤)/,
  /여러분의?\s?(?:생각|의견)(?:은|이)?\s?(?:어떠(?:신가요|세요|십니까)|궁금하)|여러분은\s?어떻게\s?생각하시나요/,
  /댓글로\s?(?:알려|남겨)\s?(?:주세요|주시면|주시기)/,
  /댓글로[^.!?\n]{0,30}?(?:남겨\s?주|알려\s?주)/,
  /(?:구독|좋아요|공감)[^.!?\n]{0,30}?(?:부탁드립|부탁해\s?주|부탁드려|눌러\s?주)/,
  /(?:다음에도|앞으로도)[^.!?\n]{0,30}?만나요/,
  /(?:궁금한|궁금하신)\s?(?:점|사항|부분)[^.!?\n]{0,20}?(?:댓글|문의|알려\s?주세요)/,
  /도움이\s?되셨다면[^.!?\n]{0,30}?(?:공감|댓글|구독|좋아요)/,
  /이상으로[^.!?\n]{0,40}?(?:마치겠|마무리하겠|마무리짓겠|끝내겠|마칩니다)/,
  /(?:다음|내일)\s?(?:글|포스팅|시간|편)에서\s?(?:만나요|만나겠|뵙겠|뵐게|이어가겠|이어가요)/,
  /(?:독자|여러분)(?:의|에게)?\s?몫/,
  /(?:선택|결정|답)(?:은|이|을)\s?(?:독자|여러분|읽는\s?이)[^.!?\n]{0,24}?(?:몫|맡|달려)/,
];

const ROADMAP_FORMULA = /먼저[^.!?\n]{0,80}?(?:다음으로|다음은)[^.!?\n]{0,80}?(?:마지막으로|마지막은)[^.!?\n]{0,40}?(?:하겠습니다|하고자\s?합니다|드리겠습니다)/;
const INTEREST_OPENER = /^흥미로운\s?(?:점|것)은/;
const IMPLICATION_TAIL = /(?:이는|이것은|이\s?결과는|이\s?점에서)[^.!?\n]{0,60}?(?:시사|보여주|보여줍|말해주|말해줍|드러내)/;
const CONCLUSION_OPENER = /^(?:결론부터|핵심만|간단히)\s?(?:말하면|말씀드리면|말해드리면|정리하면)/;
const IMAGINE_OPENER = /상상해\s?(?:보세요|봅시다|보자|보십시오|보시겠어요|보시렵니까)/;
const READER_THANKS = /(?:읽어|봐|방문해|찾아)\s?주셔서\s?감사/;
const QUESTION_WORD = /(?:무엇|어떻게|어떤|어떨|왜|무슨)/;
const QUESTION_TAIL = /(?:까요|인가요|가요|나요|일지\s?알아보)/;
const ANSWER_LEAD = /^(?:바로\s|그것은\s|그게\s?바로\s|답은\s|정답은\s|그\s?이유는\s|이유는\s|비결은\s|핵심은\s|그\s?답은\s)/;
const STRATEGY_WORD = /(?:방법|기준|원칙|전략|습관|방식|차이|핵심|자세|점검|요소|역할|의미|실천|활용|접근|해법|비결|선택|중요|과제|문제|방향|목표|메시지)/;
const DISCOURSE_LEAD = /^(?:그렇다면|그러면|그런데|그래서)/;

const INVITATION_OPENER = /^(?:혹시|당신도|여러분도|여러분[,\s]+혹시)/;
const SHARED_CONCERN = /(고민|걱정|어렵|어려|힘들|힘듦|불안|피곤|피로|스트레스)/;
const QUESTION_MIN_DOC_CHARS = 60;
const QUESTION_MIN_SENTENCES = 4;

export class MetaDiscourseDetector implements Detector {
  readonly name = 'meta-discourse';

  detect(ctx: DetectContext): DetectorOutput {
    const paragraphs = ctx.doc.paragraphs;
    if (paragraphs.length === 0) return { spans: [], warnings: [] };

    const warnings: DocumentWarning[] = [];
    const prose = ctx.doc.proseSentences();
    const proseIndex = new Map(prose.map((sentence, index) => [sentence, index] as const));
    const first = paragraphs.find((paragraph) => paragraph.sentences.some((sentence) => sentence.visible !== ''));
    const last = [...paragraphs].reverse().find((paragraph) => paragraph.sentences.some((sentence) => sentence.visible !== ''));
    const firstSentences = first ? first.sentences.filter((sentence) => sentence.visible !== '') : [];
    const isInterestImplication = (index: number): boolean =>
      ctx.genre === '일반' &&
      INTEREST_OPENER.test(firstSentences[index].visible) &&
      (IMPLICATION_TAIL.test(firstSentences[index].visible) ||
        firstSentences.slice(index + 1, index + 3).some((sentence) => IMPLICATION_TAIL.test(sentence.visible)));
    const openerSentences = firstSentences.filter(
      (sentence, index) =>
        OPENER_FORMULAS.some((formula) => formula.test(sentence.visible)) ||
        (ctx.genre === '일반' && ROADMAP_FORMULA.test(sentence.visible)) ||
        (ctx.genre === '일반' && IMAGINE_OPENER.test(sentence.visible)) ||
        (ctx.genre === '일반' && CONCLUSION_OPENER.test(sentence.visible)) ||
        isInterestImplication(index),
    );
    if (openerSentences.length > 0) {
      const openers = openerSentences.map((sentence) => proseIndex.get(sentence)! + 1);
      warnings.push({
        id: 'M-META-OPEN',
        name: '글 도입 인사말·예고',
        value: openers.length,
        message: `도입 인사말이나 예고가 ${openers.length}문장 있습니다. 걸린 문장: ${describeSentenceNumbers(openers)}. "오늘은 ~ 알아보겠습니다", "흥미로운 점은 ~ 입니다. 이는 ~ 시사합니다", "결론부터 말하면 ~", "상상해 보세요" 같은 문장을 지우고 첫 내용부터 시작합니다.`,
        sentenceRange: sentenceRangeOf(openers),
      });
    }

    const closing = last ? last.sentences.filter((sentence) => sentence.visible !== '').slice(-2) : [];
    const closerSentences = closing.filter(
      (sentence) =>
        CLOSER_FORMULAS.some((formula) => formula.test(sentence.visible)) ||
        (ctx.genre === '일반' && READER_THANKS.test(sentence.visible)),
    );
    if (closerSentences.length > 0) {
      const closers = closerSentences.map((sentence) => proseIndex.get(sentence)! + 1);
      warnings.push({
        id: 'M-META-CLOSE',
        name: '글 마무리 인사·댓글 부탁',
        value: closers.length,
        message: `마무리 인사나 댓글 부탁이 ${closers.length}문장 있습니다. 걸린 문장: ${describeSentenceNumbers(closers)}. "지금까지 ~ 알아보았습니다", "선택은 독자의 몫으로 남습니다", "읽어주셔서 감사합니다" 같은 문장을 지우고 마지막 내용 문장으로 끝냅니다.`,
        sentenceRange: sentenceRangeOf(closers),
      });
    }

    const strategyQuestions =
      ctx.genre === '일반'
        ? prose.flatMap((sentence, index) =>
            index > 0 &&
            index < prose.length - 1 &&
            QUESTION_WORD.test(sentence.visible) &&
            QUESTION_TAIL.test(sentence.visible) &&
            (STRATEGY_WORD.test(sentence.visible) || DISCOURSE_LEAD.test(sentence.visible))
              ? [index + 1]
              : [],
          )
        : [];
    const pairQuestions =
      ctx.genre === '일반'
        ? prose.flatMap((sentence, index) =>
            index < prose.length - 1 &&
            QUESTION_WORD.test(sentence.visible) &&
            QUESTION_TAIL.test(sentence.visible) &&
            ANSWER_LEAD.test(prose[index + 1].visible)
              ? [index + 1]
              : [],
          )
        : [];
    const invitationQuestions =
      ctx.genre === '일반'
        ? prose.flatMap((sentence, index) =>
            INVITATION_OPENER.test(sentence.visible) &&
            SHARED_CONCERN.test(sentence.visible) &&
            QUESTION_TAIL.test(sentence.visible)
              ? [index + 1]
              : [],
          )
        : [];
    const longEnough = prose.length >= QUESTION_MIN_SENTENCES && ctx.doc.bodyChars() >= QUESTION_MIN_DOC_CHARS;
    const questions = [...new Set([...(longEnough ? strategyQuestions : []), ...pairQuestions, ...invitationQuestions])].sort(
      (a, b) => a - b,
    );
    if (questions.length > 0) {
      const answerNumbers = pairQuestions.map((number) => number + 1);
      warnings.push({
        id: 'M-META-QUESTION',
        name: '답을 유도하는 수사 의문문',
        value: questions.length,
        message: `답을 유도하는 의문문이 ${questions.length}문장 있습니다. 걸린 문장: ${describeSentenceNumbers(questions)}. "~무엇일까요?" 같은 물음 대신 답을 바로 서술합니다.`,
        sentenceRange: sentenceRangeOf([...questions, ...answerNumbers]),
      });
    }

    return { spans: [], warnings };
  }
}
