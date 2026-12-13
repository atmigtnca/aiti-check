export interface MeaningPair {
  before: string;
  after: string;
}

export const POLARITY_FLIPS: MeaningPair[] = [
  { before: '이 정책은 실효가 없다.', after: '이 정책은 실효가 있다.' },
  { before: '참석자들은 회의에 동의하지 않았다.', after: '참석자들은 회의에 동의했다.' },
  { before: '아직 검증되지 않았습니다.', after: '이미 검증되었습니다.' },
  { before: '이 방법은 한계가 있다.', after: '이 방법은 한계가 없다.' },
  { before: '아무도 반대하지 않았다.', after: '모두가 반대했다.' },
  { before: '그는 시험에 합격하지 못했다.', after: '그는 시험에 합격했다.' },
  { before: '이 제품은 소음이 적다.', after: '이 제품은 소음이 전혀 없다.' },
  { before: '예산은 아직 확정되지 않았다.', after: '예산은 이미 확정되었다.' },
  { before: '이 결정은 공정하지 않다.', after: '이 결정은 공정하다.' },
  { before: '아이들은 밖에 나가지 못하게 했다.', after: '아이들은 밖에 나가게 했다.' },
  { before: '검사 결과에 오류가 없습니다.', after: '검사 결과에 오류가 있습니다.' },
  { before: '그 주장은 근거가 부족하지 않다.', after: '그 주장은 근거가 부족하다.' },
];

export const MEANING_KEPT: MeaningPair[] = [
  { before: '비용이 낮습니다. 속도도 빠릅니다.', after: '비용이 낮다. 속도도 빠르다.' },
  { before: '예외가 없습니다.', after: '예외가 없다.' },
  { before: '이 방법은 한계가 없다.', after: '이 방법에는 한계가 없다.' },
  { before: '그는 가지 못했다.', after: '그는 끝내 가지 못했다.' },
  { before: '문제없이 작동합니다.', after: '문제없이 잘 작동합니다.' },
  { before: '아직 검증되지 않았습니다.', after: '아직 검증되지 않았다.' },
  { before: '아무도 반대하지 않았다.', after: '아무도 반대하지 않았다고 한다.' },
  { before: '이 제품은 소음이 거의 없다.', after: '이 제품의 소음은 거의 없다.' },
  { before: '예산은 확정되지 않았다.', after: '예산은 아직 확정되지 않았다.' },
  { before: '그는 "안 간다"고 했다.', after: '그는 "안 간다"고 말했다.' },
];
