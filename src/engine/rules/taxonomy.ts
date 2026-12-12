import type { Severity } from '../types';

export interface TaxonomyPattern {
  id: string;
  name: string;
  severity: Severity;
  prescription: string;
  regex: string;
  scope: 'each' | 'document' | 'paragraph';
  minCount: number;
  escalatingSeverity?: { atLeast: number; severity: Severity }[];
  requiresSentenceStart?: boolean;
  positionFrom?: number;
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
    escalatingSeverity: [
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
    regex: '(?:가장|매우)\\s?중요한?\\s?(?:과제|요소|역할|부분|문제|쟁점|것)(?:\\s?중\\s?하나|이라고\\s?할\\s?수\\s?있다)|매우\\s?중요하다|반드시\\s?기억해야|시사하는\\s?바가\\s?크|주목할\\s?만하다|간과할\\s?수\\s?없|무시할\\s?수\\s?없|지평을\\s?연|방점을\\s?찍|의미가\\s?적지\\s?않|의미심장하',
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
  {
    id: 'A-21',
    name: '"단순한 X를 넘어" 범위 상승',
    severity: 'S2',
    prescription: '"단순한 X를 넘어 Y"를 "X뿐 아니라 Y" 또는 Y만 직접 서술한다.',
    regex: '단순한?\\s[^.!?\\n]{1,40}?(?:을|를)\\s?넘어',
    scope: 'each',
    minCount: 1,
  },
  {
    id: 'C-8',
    name: '부정-긍정 대구 연쇄',
    severity: 'S1',
    prescription: '연쇄 중 하나만 살리고 나머지는 직접 단언으로 바꾼다. "A가 아니라 B"는 "B가 핵심이다"로 푼다.',
    regex: '(?:것|게)\\s?이?\\s?아니라|것(?:은|이)\\s?아니다|(?:이|가)\\s?아니라|라기보다',
    scope: 'document',
    minCount: 2,
  },
  {
    id: 'D-11',
    name: '결말부 막연한 시간지평',
    severity: 'S2',
    prescription: '시간어를 지우거나 원문에 있는 실제 시점·조건으로 바꾼다. 없는 시점은 지어내지 않는다.',
    regex: '(?:향후|앞으로|중장기적으로|장기적으로)\\s',
    scope: 'each',
    minCount: 1,
    requiresSentenceStart: true,
    positionFrom: 0.7,
  },
  {
    id: 'D-12',
    name: '내용 없는 반론 문패',
    severity: 'S2',
    prescription: '문패 문장을 지우고 실제 과제를 첫 문장에 바로 쓴다.',
    regex: '(?:물론|다만|그러나|한편|하지만)?\\s*(?:과제|한계|아쉬운\\s?점|문제점)(?:도|가|는)\\s?(?:남아\\s?있(?:다|습니다)|분명하(?:다|습니다)|존재한다|있(?:다|습니다))\\s*[.!?]',
    scope: 'each',
    minCount: 1,
    requiresSentenceStart: true,
  },
];
