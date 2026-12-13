import type { PatternSpec } from './patternSpec';

export const SHORT_PROSE_PATTERNS: PatternSpec[] = [
  {
    id: 'A-23',
    name: '"선택이 아닌 필수" 상투적 단정',
    severity: 'S2',
    prescription:
      '"선택이 아닌 필수" 대신 무엇이 왜 필요해졌는지 그 자리에서 밝힌다. 근거가 없으면 단정을 지우고 실제 사례만 남긴다.',
    regex: '(?:선택|옵션)\\s?(?:사항)?(?:이|은|가)?\\s?(?:아닌|아니라)\\s?(?:필수|의무)|(?:더\\s?이상|이제는?)\\s?[^.!?\\n]{0,12}?선택\\s?(?:사항|지|이)?이?\\s?(?:아닙니다|아니다|아니게)',
    scope: 'each',
    minCount: 1,
    skipGenres: [],
  },
  {
    id: 'A-24',
    name: '여행·성장 글의 상투적 마무리',
    severity: 'S2',
    prescription:
      '"시야를 넓혀 준다", "잊지 못할 추억" 같은 마무리 대신 그 자리에서 보고 들은 일을 하나 적는다. 어떤 장면이 남았는지 쓰면 상투구가 필요 없어진다.',
    regex: '(?:시야|견문|안목)를?\\s?(?:넓혀|넓히|넓어)|잊지\\s?못할\\s?(?:추억|기억|순간|경험)|잊을\\s?수\\s?없는\\s?(?:추억|기억|순간|경험)',
    scope: 'each',
    minCount: 1,
    skipGenres: [],
  },
  {
    id: 'E-11',
    name: '"가속화·극대화" 추상 변화 동사',
    severity: 'S2',
    prescription:
      '"가속화한다", "극대화한다" 대신 무엇이 얼마나 달라지는지 적는다. 수치나 사례가 없으면 그 동사를 지우고 사실만 쓴다.',
    regex: '(?:가속화|극대화|고도화|증폭)(?:되|돼|됩|됨|하|합|한|할|했|함|시|시키)(?:니다|니까|는|고|여|어|었|겠|면)?',
    scope: 'each',
    minCount: 1,
    skipGenres: ['메일'],
  },
];
