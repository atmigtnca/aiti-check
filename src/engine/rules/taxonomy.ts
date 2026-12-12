import type { Severity } from '../types';

/**
 * 원본 ai-tell-taxonomy.md에서 정규식으로 잡을 수 있는 패턴.
 * id·이름·심각도·처방은 원본에서, 정규식과 횟수 조건 표현은 이 저장소에서 만들었다.
 * scope: 'each' = 나올 때마다, 'document' = 문서 전체 횟수, 'paragraph' = 한 문단 안 횟수.
 */
export interface TaxonomyPattern {
  id: string;
  name: string;
  severity: Severity;
  prescription: string;
  regex: string;
  scope: 'each' | 'document' | 'paragraph';
  /** 횟수 조건의 기본값. 장르 키트가 임계값을 바꿀 수 있다. */
  minCount: number;
  /** 횟수에 따라 심각도가 달라지는 패턴(C-11: 3~5회 S2, 6회+ S1). */
  severityByCount?: { atLeast: number; severity: Severity }[];
}

export const TAXONOMY_PATTERNS: TaxonomyPattern[] = [
  {
    id: 'A-2',
    name: '"~를 통해" 남발',
    severity: 'S2',
    prescription: '한 문단에 3회 이상일 때 "~로", "~해서", "~함으로써"로 분산. 1~2회는 보존.',
    regex: '(?:을|를)\\s?통(?:해|하여)',
    scope: 'paragraph',
    minCount: 3,
  },
  {
    id: 'A-3',
    name: '"~에 있어(서)"',
    severity: 'S1',
    prescription: '"~에서", "~할 때"로 바꾼다. 한 문서에 3회 이상 반복될 때만 제거.',
    regex: '에\\s?있어(?:서)?(?![가-힣])',
    scope: 'document',
    minCount: 3,
  },
  {
    id: 'A-8',
    name: '이중 피동 "~되어진다/~지게 된다"',
    severity: 'S1',
    prescription: '가능하면 능동으로. 못 바꾸면 단일 피동.',
    regex: '되어\\s?(?:진|지|져)|[가-힣]지게\\s?(?:된|되)',
    scope: 'each',
    minCount: 1,
  },
  {
    id: 'A-9',
    name: '"~에 의해" 피동문',
    severity: 'S2',
    prescription: '행위자를 주어로 복귀.',
    regex: '에\\s?의(?:해|하여|한)(?![가-힣])',
    scope: 'each',
    minCount: 1,
  },
  {
    id: 'A-19',
    name: '이중 조사 결합(-에서의·-으로의·-에의 등)',
    severity: 'S2',
    prescription: '조사를 하나로 줄이거나 절로 풀어 쓴다. 예) "학교에서의 생활" → "학교 생활", "학교에서 지내는 일".',
    regex: '[가-힣](?:으로부터|로부터|에서|에로|으로|에)의(?![가-힣])',
    scope: 'each',
    minCount: 1,
  },
  {
    id: 'C-11',
    name: '연결어미 뒤 쉼표',
    severity: 'S1',
    prescription: '연결어미 뒤 쉼표를 일괄 제거. 호흡이 길면 마침표로 끊는다. 한 문서 6회 이상 S1, 3~5회 S2.',
    regex: '[가-힣](?:고|며|지만|면서|아서|어서|는데),',
    scope: 'document',
    minCount: 3,
    severityByCount: [
      { atLeast: 6, severity: 'S1' },
      { atLeast: 3, severity: 'S2' },
    ],
  },
  {
    id: 'D-1',
    name: '결산·요약 상투구',
    severity: 'S1',
    prescription: '결산 문장을 지우거나 앞 문단의 구체 결론으로 대신한다.',
    regex: '결론적으로|요약하면|종합하면|정리하자면|라고\\s?(?:할|볼)\\s?수\\s?있다|라\\s?하겠다|에\\s?다름\\s?아니다',
    scope: 'each',
    minCount: 1,
  },
  {
    id: 'D-2',
    name: '의의·중요성 과장',
    severity: 'S1',
    prescription: '삭제하거나 구체 결론으로 바꾼다.',
    regex: '매우\\s?중요하다|반드시\\s?기억해야|시사하는\\s?바가\\s?크|주목할\\s?만하다|간과할\\s?수\\s?없|무시할\\s?수\\s?없|지평을\\s?연|방점을\\s?찍|의미가\\s?적지\\s?않|의미심장하',
    scope: 'each',
    minCount: 1,
  },
  {
    id: 'D-8',
    name: '분열문 "필요한/중요한 것은 X이다"',
    severity: 'S2',
    prescription: '주어-서술 직결로 편다. 예) "필요한 것은 방향이다" → "방향이 필요하다".',
    regex: '(?:필요한|중요한)\\s?것은',
    scope: 'each',
    minCount: 1,
  },
  {
    id: 'H-4',
    name: '"즉" 남발',
    severity: 'S2',
    prescription: '재진술이 아닌 "즉"은 지우고 문장을 바로 잇는다. 진짜 재진술만 남긴다.',
    regex: '(?<![가-힣])즉(?![가-힣])',
    scope: 'document',
    minCount: 3,
  },
  {
    id: 'I-3',
    name: '형식명사 결산 "~다는 것이다/뜻이다/점이다"',
    severity: 'S2',
    prescription: '종결어미로 직결한다. 예) "변화가 크다는 것이다" → "변화가 크다". 한 문서에 2회 이하.',
    regex: '[다라]는\\s?(?:것|뜻|점)이다',
    scope: 'document',
    minCount: 3,
  },
  {
    id: 'J-1',
    name: '과도한 볼드',
    severity: 'S2',
    prescription: '본문에서 볼드는 거의 제거. 시각적 소음만 발생.',
    regex: '\\*\\*[^*\\n]+\\*\\*',
    scope: 'document',
    minCount: 3,
  },
];
