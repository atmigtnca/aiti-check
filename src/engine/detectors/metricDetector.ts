import type { ParagraphNode, SentenceNode } from '../document';
import { sameEndingRunFor } from '../genre';
import { WEIGHTS } from '../score';
import { describeSentenceNumbers, sentenceRangeOf } from '../sentenceRange';
import type { DocumentWarning, Span } from '../types';
import type { DetectContext, Detector, DetectorOutput } from './detector';

const CONNECTIVE_COMMA = /[가-힣](?:고|며|지만|면서|아서|어서|는데),/g;
const CONNECTIVE = /[가-힣](?:고|며|지만|면서|아서|어서|는데)(?=[,\s])/g;
const ENDING = /([가-힣]{1,2})[.?!…]*["'”’)]*$/;
const DUTY_ENDING = /(?:야\s?(?:한다|합니다|해(?:요)?)|필요가\s?있(?:다|습니다)|요구된(?:다|습니다))\s*[.?!…]*["'”’)\]]*$/;
const NOUN_PARTICLES = ['으로서', '으로써', '에서는', '에게서', '이라고', '에서', '에게', '에는', '으로', '라도', '부터', '까지', '보다', '처럼', '만큼', '조차', '마저', '이나', '라면', '라고', '은', '는', '이', '가', '을', '를', '의', '에', '도', '와', '과', '로', '만', '나', '든'];
const NON_NOUN_WORD_LIST = [
  '그러나', '그런데', '그러면', '그러므로', '그래서', '그리고', '하지만', '따라서', '또한', '다만', '비록', '만약', '아마', '이미', '아직', '매우', '무척', '특히',
  '점점', '함께', '모두', '다시', '먼저', '오히려', '반드시', '결국', '결코', '훨씬', '거의', '전혀', '여전히', '이제', '지금', '바로', '서로', '아예', '물론',
  '실제로', '사실', '대체로', '흔히', '가끔', '자주', '늘', '과연', '설마', '아무리', '혹시', '아울러', '나아가', '즉', '예컨대', '그저', '또는',
];
const NON_NOUN_WORDS: Record<string, true> = Object.fromEntries(NON_NOUN_WORD_LIST.map((word): [string, true] => [word, true]));
const SENTENCE_OPENERS = ['또한', '따라서', '그러나', '하지만', '이를 통해', '결론적으로', '먼저', '이처럼', '아울러', '나아가', '그런데', '그래서', '다시 말해', '예를 들어'];
const ORDINAL_OPENERS = ['첫째', '둘째', '셋째', '넷째', '다섯째'];
const ORDINAL_OPENER = /^(?:첫째|둘째|셋째|넷째|다섯째)(?:\s?[,.]|\s?(?:은|는|이|가|도|로|만|부터|까지)|\s?$)/;
const SHORT_PARAGRAPH_RATIO = 0.75;
const SHORT_PARAGRAPH_MIN_PARAGRAPHS = 4;
const UNIFORM_SCORE_MIN_SENTENCES = 5;
const UNIFORM_SCORE_MAX_CV = 0.4;
const UNIFORM_SCORE_MIN_TYPE_TOKEN_RATIO = 0.85;
const UNIFORM_SCORE_HIGH_TYPE_TOKEN_RATIO = 0.9;
const UNIFORM_SCORE_PRESCRIPTION = '문장 길이를 섞습니다. 짧게 끊을 문장과 정보를 붙여 늘릴 문장을 고릅니다.';

export class MetricDetector implements Detector {
  readonly name = 'metric';

  detect(ctx: DetectContext): DetectorOutput {
    const t = ctx.thresholds;
    const prose = ctx.doc.proseSentences();
    const proseNumber = new Map(prose.map((sentence, index) => [sentence, index + 1] as const));
    const sentences = prose.map((s) => s.visible);
    const warnings: DocumentWarning[] = [];
    if (sentences.length === 0) return { spans: [], warnings };

    const commaRatio = sentences.filter((s) => s.includes(',')).length / sentences.length;
    if (sentences.length >= 4 && commaRatio > t.commaSentenceRatio) {
      warnings.push({ id: 'M-COMMA', name: '쉼표 포함 문장 비율', value: round(commaRatio), message: `쉼표가 든 문장이 ${pct(commaRatio)}입니다.` });
    }

    const text = ctx.doc.prose();
    const connectives = text.match(CONNECTIVE)?.length ?? 0;
    const withComma = text.match(CONNECTIVE_COMMA)?.length ?? 0;
    const connRatio = connectives === 0 ? 0 : withComma / connectives;
    if (withComma >= 3 && connRatio > t.connectiveCommaRatio) {
      warnings.push({ id: 'M-CONN-COMMA', name: '연결어미 뒤 쉼표 비율', value: round(connRatio), message: `연결어미 ${connectives}개 중 ${withComma}개 뒤에 쉼표가 있습니다.` });
    }

    let run = 1;
    let runStart = 0;
    let maxRun = 1;
    let bestStart = 0;
    let bestEnding = ENDING.exec(sentences[0])?.[1] ?? '';
    let prev = bestEnding;
    for (let index = 1; index < sentences.length; index += 1) {
      const end = ENDING.exec(sentences[index])?.[1] ?? '';
      if (end && end === prev) {
        run += 1;
      } else {
        run = 1;
        runStart = index;
      }
      if (run > maxRun) {
        maxRun = run;
        bestStart = runStart;
        bestEnding = end;
      }
      prev = end;
    }
    if (maxRun >= sameEndingRunFor(t, text)) {
      const numbers = Array.from({ length: maxRun }, (_, offset) => bestStart + offset + 1);
      warnings.push({
        id: 'M-SAME-ENDING',
        name: '같은 종결어미 연속',
        value: maxRun,
        message: `같은 종결어미("${bestEnding}")가 ${maxRun}문장 연속됩니다. 걸린 문장: ${describeSentenceNumbers(numbers)}.`,
        sentenceRange: sentenceRangeOf(numbers),
      });
    }

    const spans: Span[] = [];
    if (sentences.length >= UNIFORM_SCORE_MIN_SENTENCES) {
      const lens = sentences.map((s) => s.length);
      const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
      const sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / lens.length);
      const cv = mean === 0 ? 0 : sd / mean;
      if (cv < t.lengthUniformityCv) {
        warnings.push({ id: 'M-UNIFORM', name: '문장 길이 균일성', value: round(cv), message: `문장 길이가 고릅니다(변동계수 ${round(cv)}).` });
      }
      const words = text.match(/[가-힣]+/g) ?? [];
      const typeTokenRatio = words.length === 0 ? 0 : new Set(words).size / words.length;
      if (cv < UNIFORM_SCORE_MAX_CV && typeTokenRatio > UNIFORM_SCORE_MIN_TYPE_TOKEN_RATIO) {
        const highTier = typeTokenRatio > UNIFORM_SCORE_HIGH_TYPE_TOKEN_RATIO;
        const representative = prose[lens.reduce((best, len, index) => (Math.abs(len - mean) < Math.abs(lens[best] - mean) ? index : best), 0)];
        let start = representative.start;
        let end = representative.end;
        while (start < end && /\s/.test(ctx.doc.text[start] ?? '')) start += 1;
        while (end > start && /\s/.test(ctx.doc.text[end - 1] ?? '')) end -= 1;
        if (end > start) {
          spans.push({
            ruleId: 'M-UNIFORM',
            source: 'pattern',
            name: '문장 길이 균일성',
            start,
            end,
            text: ctx.doc.text.slice(start, end),
            severity: highTier ? 'S2' : 'S3',
            weight: highTier ? WEIGHTS.S2 : WEIGHTS.S3,
            prescription: UNIFORM_SCORE_PRESCRIPTION,
          });
        }
      }
    }

    const proseParagraphs = ctx.doc.paragraphs.filter((paragraph) => paragraph.sentences.some((sentence) => sentence.visible !== ''));
    const shortNumbers = proseParagraphs.flatMap((paragraph) => {
      const visible = paragraph.sentences.filter((sentence) => sentence.visible !== '');
      return visible.length === 1 ? [proseNumber.get(visible[0])!] : [];
    });
    const oneSentence = shortNumbers.length;
    const shortRatio = proseParagraphs.length === 0 ? 0 : oneSentence / proseParagraphs.length;
    if (proseParagraphs.length >= SHORT_PARAGRAPH_MIN_PARAGRAPHS && shortRatio >= SHORT_PARAGRAPH_RATIO) {
      warnings.push({
        id: 'M-SHORT-PARAGRAPHS',
        name: '한 문장뿐인 문단',
        value: oneSentence,
        message: `문단 ${proseParagraphs.length}개 중 ${oneSentence}개가 한 문장입니다. 걸린 문장: ${describeSentenceNumbers(shortNumbers)}. 이어지는 문장을 묶어 두세 문장 문단으로 만듭니다.`,
        sentenceRange: sentenceRangeOf(shortNumbers),
      });
    }

    const dutyNumbers = proseParagraphs.flatMap((paragraph) => {
      const last = paragraph.sentences.filter((sentence) => sentence.visible !== '').pop();
      return last !== undefined && DUTY_ENDING.test(last.visible) ? [proseNumber.get(last)!] : [];
    });
    if (dutyNumbers.length >= 2) {
      warnings.push({
        id: 'M-DUTY-ENDING',
        name: '당위로 끝나는 문단',
        value: dutyNumbers.length,
        message: `당위로 끝나는 문단이 ${dutyNumbers.length}개입니다. 걸린 문장: ${describeSentenceNumbers(dutyNumbers)}. 첫 문단만 남기고 나머지는 당위 문장을 문단 앞·중간으로 옮깁니다.`,
        sentenceRange: sentenceRangeOf(dutyNumbers),
      });
    }

    const openerNumbers = sentences.flatMap((sentence, index) => (isOpenerSentence(sentence) ? [index + 1] : []));
    const openerCount = openerNumbers.length;
    const openerRatio = openerCount / sentences.length;
    if (openerCount >= 2 && openerRatio > t.openerSentenceRatio) {
      warnings.push({
        id: 'M-OPENER',
        name: '접속사로 시작하는 문장',
        value: round(openerRatio),
        message: `문장 ${sentences.length}개 중 ${openerCount}개가 "또한", "따라서" 같은 접속사로 시작합니다. 걸린 문장: ${describeSentenceNumbers(openerNumbers)}. 접속사를 지우고 앞 문장과 이어 붙이거나 순서를 바꿉니다.`,
        sentenceRange: sentenceRangeOf(openerNumbers),
      });
    }

    const repeated = repeatedNoun(ctx.doc.paragraphs, t.repeatedWordSentences, proseNumber);
    if (repeated) {
      warnings.push({
        id: 'M-REPEAT-WORD',
        name: '같은 말 되풀이',
        value: repeated.sentences,
        message: `한 문단에서 "${repeated.stem}" 같은 말이 ${repeated.sentences}문장에 되풀이됩니다. 걸린 문장: ${describeSentenceNumbers(repeated.numbers)}. 두 번째부터는 지시어나 구체적인 예로 바꿉니다.`,
        sentenceRange: sentenceRangeOf(repeated.numbers),
      });
    }
    return { spans, warnings };
  }
}

function isOpenerSentence(sentence: string): boolean {
  const trimmed = sentence.trimStart();
  if (ORDINAL_OPENERS.some((opener) => trimmed.startsWith(opener))) return ORDINAL_OPENER.test(trimmed);
  return SENTENCE_OPENERS.some((opener) => trimmed.startsWith(opener));
}

interface RepeatedNoun {
  stem: string;
  sentences: number;
  numbers: number[];
}

function nounStems(sentence: string): string[] {
  const stems: string[] = [];
  for (const match of sentence.matchAll(/[가-힣]{3,}/g)) {
    const word = match[0];
    if (NON_NOUN_WORDS[word]) continue;
    const particle = NOUN_PARTICLES.find((candidate) => word.length > candidate.length + 1 && word.endsWith(candidate));
    if (particle) stems.push(word.slice(0, -particle.length));
  }
  return stems;
}

function repeatedNoun(paragraphs: readonly ParagraphNode[], minSentences: number, proseNumber: ReadonlyMap<SentenceNode, number>): RepeatedNoun | null {
  let best: RepeatedNoun | null = null;
  for (const paragraph of paragraphs) {
    const hits = new Map<string, { local: number; number: number }[]>();
    let localIndex = -1;
    for (const sentence of paragraph.sentences) {
      if (sentence.visible === '') continue;
      localIndex += 1;
      const number = proseNumber.get(sentence)!;
      for (const stem of nounStems(sentence.visible)) {
        const seen = hits.get(stem) ?? [];
        if (seen[seen.length - 1]?.local !== localIndex) seen.push({ local: localIndex, number });
        hits.set(stem, seen);
      }
    }
    for (const [stem, seen] of hits) {
      let runStart = 0;
      for (let at = 1; at <= seen.length; at += 1) {
        if (at < seen.length && seen[at].local === seen[at - 1].local + 1) continue;
        const run = seen.slice(runStart, at);
        if (run.length >= minSentences && (!best || run.length > best.sentences)) {
          best = { stem, sentences: run.length, numbers: run.map((hit) => hit.number) };
        }
        runStart = at;
      }
    }
  }
  return best;
}

const round = (n: number) => Math.round(n * 100) / 100;
const pct = (n: number) => `${Math.round(n * 100)}%`;
