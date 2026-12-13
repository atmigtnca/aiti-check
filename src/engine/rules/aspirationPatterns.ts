import type { PatternSpec } from './patternSpec';

export const ASPIRATION_PATTERNS: PatternSpec[] = [
  {
    id: 'A-35',
    name: '"~의 밑거름이 될 것입니다" 성과 예고',
    severity: 'S2',
    prescription: '"밑거름", "초석", "디딤돌"로 앞일을 예고하지 말고, 지금 무엇을 했고 다음에 무엇을 할지 적는다. 예고할 일이 없으면 문장을 지운다.',
    regex: '(?:밑거름|초석|디딤돌|토대|발판)\\s?(?:이|가)?\\s?(?:될\\s?(?:것입니다|것이다|것으로|줄)|된다|됩니다)',
    scope: 'each',
    minCount: 1,
    skipGenres: [],
  },
  {
    id: 'A-36',
    name: '"만들어 가는 문화" 구호',
    severity: 'S2',
    prescription: '"만들어 가는 문화" 같은 구호 대신 이미 있는 관행이나 이번에 정한 규칙을 적는다. 누가 무엇을 바꿨는지가 보이지 않으면 지운다.',
    regex: '만들어\\s?가(?:는|고\\s?있(?:는|습니다))\\s?(?:문화|미래|사회|세상|가치)',
    scope: 'each',
    minCount: 1,
    skipGenres: [],
  },
  {
    id: 'A-37',
    name: '"변화의 시작입니다" 구호 마무리',
    severity: 'S2',
    prescription: '"변화의 시작입니다" 대신 이번에 달라진 숫자나 장면을 적는다. 보여 줄 것이 없으면 마무리 문장을 지운다.',
    regex: '(?:변화|혁신|성장|도약|여정)의\\s?(?:시작|출발점)(?:입니다|이다|이\\s?될|일\\s?것)|(?:새로운|또\\s?다른)\\s?시작(?:입니다|이다)',
    scope: 'each',
    minCount: 1,
    skipGenres: [],
  },
  {
    id: 'A-38',
    name: '"결국 핵심은 ~입니다" 자기 정리',
    severity: 'S2',
    prescription: '"결국 핵심은 ~"으로 글을 정리하지 말고, 남길 결론 하나를 사실과 함께 적는다. 이미 말한 내용을 되풀이하면 문장을 지운다.',
    regex: '결국\\s?(?:핵심|요점)은\\s?[^.!?\\n]{1,25}?(?:입니다|이다)(?![가-힣])',
    scope: 'each',
    minCount: 1,
    skipGenres: ['논문'],
  },
];
