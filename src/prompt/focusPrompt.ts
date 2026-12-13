import type { PriorityItem, PrioritySentence } from '../engine/priority';
import { INTENSITY_LINE, TARGET_FRAMES } from './exportTemplate';
import type { Intensity, Target } from './promptBuilder';
import { protectedFactLines } from './protectedFacts';

export interface FocusPromptInput {
  sentence: string;
  items: readonly PriorityItem[];
  ignoredCount?: number;
  target?: Target;
  intensity?: Intensity;
}

const KEEP_RULES = [
  '원문의 뜻·사실·숫자·고유명사를 그대로 둡니다.',
  '한 문장으로 유지하고, 원문에 없는 내용을 더하지 않습니다.',
  '존댓말·반말과 부정·긍정 방향을 바꾸지 않습니다.',
  '고친 문장에 다른 AI 티 표현을 새로 넣지 않습니다.',
];

const MARKUP_KEEP_RULE = '코드 블록·표·링크 주소·HTML 태그는 손대지 않고 그대로 둡니다.';

function sentenceHasMarkup(sentence: string): boolean {
  return /`[^`\n]+`|!?\[[^\]\n]*\]\([^)\n]*\)|<[A-Za-z][^>\n]*>|(?:^|\n)\s*\|[^|\n]+\|/.test(sentence);
}

export function focusPrompt({ sentence, items, ignoredCount = 0, target = 'ChatGPT', intensity = '보통' }: FocusPromptInput): string {
  const frame = TARGET_FRAMES[target];
  return [
    frame.head,
    `강도: ${intensity}. ${INTENSITY_LINE[intensity]}`,
    '아래 한 문장만 고칩니다. 다른 문장과 문단은 다루지 않습니다.',
    '[지킬 것]',
    ...KEEP_RULES.map((rule) => `- ${rule}`),
    ...(sentenceHasMarkup(sentence) ? [`- ${MARKUP_KEEP_RULE}`] : []),
    ...protectedFactLines(sentence, '이 문장의'),
    '[고칠 곳]',
    ...(items.length === 0
      ? ['- 고칠 곳이 없습니다. 이 문장을 그대로 돌려주세요.']
      : items.map(
          (item) =>
            `- "${item.expression}" (${item.labels.join(' · ')}): ${item.prescriptions.join(' / ') || item.prescription}`,
        )),
    ...(ignoredCount > 0 ? [`무시로 뺀 지적 ${ignoredCount}개는 이 문장에서 다루지 않습니다.`] : []),
    frame.wrapOriginal(sentence.trim()),
    '[출력]',
    ...(target === 'Claude'
      ? ['1. 고친 문장 하나를 <revised> 태그 안에 출력합니다.', '2. 바꾼 이유 한 줄은 태그 밖에 적습니다.']
      : ['1. 고친 문장 하나', '2. 바꾼 이유 한 줄']),
  ].join('\n');
}

export function focusPrompts(
  sentences: readonly (Pick<PrioritySentence, 'number' | 'text' | 'items'> & { ignoredCount?: number })[],
  target: Target,
  intensity: Intensity,
): Map<number, string> {
  return new Map(
    sentences.map((sentence) => [
      sentence.number,
      focusPrompt({ sentence: sentence.text, items: sentence.items, ignoredCount: sentence.ignoredCount, target, intensity }),
    ]),
  );
}
