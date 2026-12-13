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

export const ANTONYM_FLIPS: MeaningPair[] = [
  { before: '지난해 판매는 12% 늘었다.', after: '지난해 판매는 12% 줄었다.' },
  { before: '이번 분기 매출은 크게 증가했다.', after: '이번 분기 매출은 크게 감소했다.' },
  { before: '신제품의 가격은 예상보다 높았다.', after: '신제품의 가격은 예상보다 낮았다.' },
  { before: '이 시스템의 처리 속도는 빠르다.', after: '이 시스템의 처리 속도는 느리다.' },
  { before: '시간이 지나면서 상황은 좋아졌다.', after: '시간이 지나면서 상황은 나빠졌다.' },
  { before: '직원 만족도가 눈에 띄게 향상됐다.', after: '직원 만족도가 눈에 띄게 악화됐다.' },
  { before: '수출 물량은 두 배로 늘었다.', after: '수출 물량은 두 배로 줄었다.' },
  { before: '실내 온도는 오르는 추세였다.', after: '실내 온도는 내리는 추세였다.' },
];

export const ANTONYM_KEPT: MeaningPair[] = [
  { before: '지난해 판매는 12% 늘었다.', after: '지난해 판매량은 12% 증가했다.' },
  { before: '비용은 낮지만 속도는 빠르다.', after: '비용이 낮고 속도도 빠르다.' },
  { before: '가격이 높아도 품질이 좋으면 산다.', after: '가격이 높더라도 품질이 좋으면 산다.' },
  { before: '매출이 늘고 비용은 줄었다.', after: '매출은 늘고 비용은 줄었다.' },
  { before: '생산량이 줄어든 대신 가격은 올랐다.', after: '생산량이 줄고 가격은 올랐다.' },
  { before: '처리 속도가 느린 대신 전력은 적게 쓴다.', after: '처리 속도가 느리지만 전력은 적게 쓴다.' },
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

export const ANTONYM_SHIFTED: MeaningPair[] = [
  { before: '결론적으로 판매량은 크게 늘었다.', after: '분기 보고서가 나왔다. 판매량은 크게 줄었다.' },
  { before: '이 시스템의 처리 속도는 빠르다.', after: '설명이 길어졌다. 이 시스템의 처리 속도는 느리다.' },
  { before: '실내 온도는 오르는 추세였다.', after: '창문을 열었다. 실내 온도는 내리는 추세였다.' },
  { before: '직원 만족도가 눈에 띄게 향상됐다.', after: '조사가 끝났다. 직원 만족도는 눈에 띄게 악화됐다.' },
  { before: '신제품 가격은 예상보다 높았다.', after: '출시일이 미뤄졌다. 신제품 가격은 예상보다 낮았다.' },
  { before: '시간이 지나면서 상황은 좋아졌다.', after: '여러 일이 있었다. 시간이 지나면서 상황은 나빠졌다.' },
];

export const POLARITY_SHIFTED: MeaningPair[] = [
  { before: '이 정책은 실효가 없다.', after: '논의가 길었다. 이 정책은 실효가 있다.' },
  { before: '참석자들은 회의에 동의하지 않았다.', after: '회의는 길었다. 참석자들은 회의에 동의했다.' },
  { before: '예산은 아직 확정되지 않았다.', after: '검토가 이어졌다. 예산은 이미 확정되었다.' },
  { before: '이 결정은 공정하다.', after: '반대가 있었다. 이 결정은 공정하지 않다.' },
  { before: '검사 결과에 오류가 없습니다.', after: '점검이 끝났습니다. 검사 결과에 오류가 있습니다.' },
  { before: '아이들은 밖에 나가지 못하게 했다.', after: '비가 왔다. 아이들은 밖에 나가게 했다.' },
];

export const SHIFTED_KEPT: MeaningPair[] = [
  { before: '판매량은 크게 늘었다.', after: '보고서가 나왔다. 판매량은 크게 늘었다.' },
  { before: '매출이 늘고 비용은 줄었다.', after: '시장이 커졌다. 매출은 늘고 비용은 줄었다.' },
  { before: '이 정책은 실효가 없다.', after: '논의가 길었다. 이 정책은 실효가 없다.' },
  { before: '가격이 높아도 품질이 좋으면 산다.', after: '시장이 달라졌다. 가격이 높아도 품질이 좋으면 산다.' },
  { before: '처리 속도는 빠르다.', after: '가격이 올랐다. 처리 속도는 빠르다.' },
  { before: '실효가 없다는 평가가 많다. 예산은 확정되지 않았다.', after: '평가가 이어졌다. 실효가 없다는 평가가 많다. 예산은 확정되지 않았다.' },
  { before: '지난해 판매는 12% 늘었다.', after: '올해 재고는 12% 줄었다. 지난해 판매는 12% 늘었다.' },
];

export const ANTONYM_SIZE_FLIPS: MeaningPair[] = [
  { before: '두 회사의 격차는 지난해보다 커졌다.', after: '두 회사의 격차는 지난해보다 작아졌다.' },
  { before: '도시와 농촌의 소득 격차가 벌어졌다.', after: '도시와 농촌의 소득 격차가 좁혀졌다.' },
  { before: '시장 규모는 꾸준히 커졌다.', after: '시장 규모는 꾸준히 작아졌다.' },
  { before: '문제가 생각보다 빨리 커졌다.', after: '문제가 생각보다 빨리 작아졌다.' },
  { before: '세대 간 인식 차이가 벌어지고 있다.', after: '세대 간 인식 차이가 좁혀지고 있다.' },
  { before: '두 팀의 실력 차는 좁혀졌다.', after: '두 팀의 실력 차는 벌어졌다.' },
];

export const ANTONYM_SIZE_KEPT: MeaningPair[] = [
  { before: '격차가 커졌다.', after: '격차가 더 벌어졌다.' },
  { before: '시장이 작아졌다.', after: '시장이 줄어들었다.' },
  { before: '문제가 커졌지만 대응도 빨라졌다.', after: '문제는 커졌지만 대응도 빨라졌다.' },
  { before: '작은 마을에 큰 공장이 들어섰다.', after: '조그만 마을에 큰 공장이 들어섰다.' },
  { before: '격차가 벌어지는 대신 비용은 줄었다.', after: '격차가 커지는 대신 비용은 줄었다.' },
];

const FAR_FILLERS =
  '회의가 시작됐다. 안건이 정리됐다. 의견이 오갔다. 일정이 조정됐다. 자료가 배포됐다. 질문이 나왔다. 답변이 이어졌다. 잠깐 쉬었다. 논의가 깊어졌다. 결론이 모아졌다.';

export const ANTONYM_FAR_SHIFTED: MeaningPair[] = [
  { before: '판매량은 크게 늘었다.', after: `${FAR_FILLERS} 판매량은 크게 줄었다.` },
  { before: '이 시스템의 처리 속도는 빠르다.', after: `${FAR_FILLERS} 이 시스템의 처리 속도는 느리다.` },
  { before: '신제품의 가격은 예상보다 높았다.', after: `${FAR_FILLERS} 신제품의 가격은 예상보다 낮았다.` },
  { before: '시간이 지나면서 상황은 좋아졌다.', after: `${FAR_FILLERS} 시간이 지나면서 상황은 나빠졌다.` },
  { before: '시장 규모는 꾸준히 커졌다.', after: `${FAR_FILLERS} 시장 규모는 꾸준히 작아졌다.` },
  { before: '직원 만족도가 눈에 띄게 향상됐다.', after: `${FAR_FILLERS} 직원 만족도가 눈에 띄게 악화됐다.` },
];

export const FAR_SHIFTED_KEPT: MeaningPair[] = [
  { before: '판매량은 크게 늘었다.', after: `${FAR_FILLERS} 매출은 크게 늘었다.` },
  { before: '이 시스템의 처리 속도는 빠르다.', after: `${FAR_FILLERS} 이 도구의 처리 속도는 빠르다.` },
  { before: '신제품의 가격은 예상보다 높았다.', after: `${FAR_FILLERS} 신제품 가격은 예상보다 높다.` },
  { before: '시간이 지나면서 상황은 좋아졌다.', after: `${FAR_FILLERS} 시간이 흐르면서 상황은 좋아졌다.` },
  { before: '시장 규모는 꾸준히 커졌다.', after: `${FAR_FILLERS} 시장 크기는 꾸준히 커졌다.` },
  { before: '직원 만족도가 눈에 띄게 향상됐다.', after: `${FAR_FILLERS} 직원 만족도는 눈에 띄게 향상됐다.` },
];

const FARTHER_FILLERS = Array.from({ length: 24 }, (_, i) => `안건 ${i + 1}번 자료를 검토했다.`).join(' ');

export const ANTONYM_FARTHER_SHIFTED: MeaningPair[] = [
  { before: '판매량은 크게 늘었다.', after: `${FARTHER_FILLERS} 판매량은 크게 줄었다.` },
  { before: '이 시스템의 처리 속도는 빠르다.', after: `${FARTHER_FILLERS} 이 시스템의 처리 속도는 느리다.` },
  { before: '신제품의 가격은 예상보다 높았다.', after: `${FARTHER_FILLERS} 신제품의 가격은 예상보다 낮았다.` },
  { before: '시간이 지나면서 상황은 좋아졌다.', after: `${FARTHER_FILLERS} 시간이 지나면서 상황은 나빠졌다.` },
  { before: '시장 규모는 꾸준히 커졌다.', after: `${FARTHER_FILLERS} 시장 규모는 꾸준히 작아졌다.` },
  { before: '직원 만족도가 눈에 띄게 향상됐다.', after: `${FARTHER_FILLERS} 직원 만족도가 눈에 띄게 악화됐다.` },
];

export const FARTHER_SHIFTED_KEPT: MeaningPair[] = [
  { before: '판매량은 크게 늘었다.', after: `${FARTHER_FILLERS} 매출은 크게 늘었다.` },
  { before: '이 시스템의 처리 속도는 빠르다.', after: `${FARTHER_FILLERS} 이 도구의 처리 속도는 빠르다.` },
  { before: '신제품의 가격은 예상보다 높았다.', after: `${FARTHER_FILLERS} 신제품 가격은 예상보다 높다.` },
  { before: '시간이 지나면서 상황은 좋아졌다.', after: `${FARTHER_FILLERS} 시간이 흐르면서 상황은 좋아졌다.` },
  { before: '시장 규모는 꾸준히 커졌다.', after: `${FARTHER_FILLERS} 시장 크기는 꾸준히 커졌다.` },
  { before: '직원 만족도가 눈에 띄게 향상됐다.', after: `${FARTHER_FILLERS} 직원 만족도는 눈에 띄게 향상됐다.` },
];

export const NEGATION_WORD_KEPT: MeaningPair[] = [
  { before: '쓰레기를 없앴다.', after: '쓰레기를 치웠다.' },
  { before: '그는 못지않게 뛰어났다.', after: '그는 매우 뛰어났다.' },
  { before: '못생긴 인상을 남겼다.', after: '험상궂은 인상을 남겼다.' },
  { before: '오염 물질을 없애는 방법을 찾았다.', after: '오염 물질을 제거하는 방법을 찾았다.' },
];

export const NEGATION_RUDE_KEPT: MeaningPair[] = [
  { before: '그는 못하게 굴었다.', after: '그는 무례하게 굴었다.' },
  { before: '그는 못되게 굴었다.', after: '그는 무례하게 굴었다.' },
  { before: '그는 못되게 대했다.', after: '그는 무례하게 대했다.' },
  { before: '그는 못하게 대했다.', after: '그는 무례하게 대했다.' },
  { before: '그녀는 못하게 말했다.', after: '그녀는 무례하게 말했다.' },
  { before: '그는 못된 말을 했다.', after: '그는 무례한 말을 했다.' },
  { before: '그는 못할 짓을 했다.', after: '그는 무례한 짓을 했다.' },
  { before: '어른을 못되게 대했다.', after: '어른을 무례하게 대했다.' },
  { before: '그는 못하게 응대했다.', after: '그는 무례하게 응대했다.' },
  { before: '그는 못되게 행동했다.', after: '그는 무례하게 행동했다.' },
];

export const NEGATION_RUDE_FLIPS: MeaningPair[] = [
  { before: '나가지 못하게 했다.', after: '나가지 못하게 하지 않았다.' },
  { before: '그는 못하게 했다.', after: '그는 하게 했다.' },
  { before: '그는 나가지 못하게 말했다.', after: '그는 나가지 못하게 하지 않았다.' },
  { before: '그는 못 가게 했다.', after: '그는 가게 했다.' },
  { before: '그 일을 못 했다.', after: '그 일을 잘했다.' },
];

export const NEGATION_WORD_FLIPS: MeaningPair[] = [
  { before: '그는 쓰레기를 없애지 않았다.', after: '그는 쓰레기를 없애 버렸다.' },
  { before: '그는 끝내 가지 못했다.', after: '그는 끝내 갔다.' },
  { before: '아이는 밖에 나가지 못하게 했다.', after: '아이는 밖에 나가게 했다.' },
];

export const ANTONYM_AHEAD_FLIPS: MeaningPair[] = [
  { before: 'A사는 경쟁사를 앞서 있다.', after: 'A사는 경쟁사에 뒤처져 있다.' },
  { before: '지난해 시장점유율에서 B사가 앞섰다.', after: '지난해 시장점유율에서 B사가 뒤처졌다.' },
  { before: '우리 팀이 상대 팀을 앞섰다.', after: '우리 팀이 상대 팀에 뒤처졌다.' },
  { before: '점유율은 경쟁사를 앞서는 수준이었다.', after: '점유율은 경쟁사에 뒤처지는 수준이었다.' },
  { before: '선두를 달리며 경쟁사를 앞서 갔다.', after: '선두를 달리며 경쟁사에 뒤처져 갔다.' },
  { before: '두 회사 중 B사가 앞섰다.', after: '두 회사 중 B사가 뒤처졌다.' },
];

export const ANTONYM_AHEAD_KEPT: MeaningPair[] = [
  { before: '그는 경쟁사를 앞서 있다.', after: '그는 경쟁사보다 앞서 있다.' },
  { before: '회의 앞에서 발표했다.', after: '회의장에서 발표했다.' },
  { before: '앞선 회의를 마치고 자료를 정리했다.', after: '지난 회의를 마치고 자료를 정리했다.' },
  { before: 'A사는 B사를 앞섰고 C사는 D사에 뒤처졌다.', after: 'A사는 B사보다 앞섰고 C사는 D사보다 뒤처졌다.' },
  { before: '그는 출발에서 뒤처졌지만 끝까지 달렸다.', after: '그는 출발에서 밀렸지만 끝까지 달렸다.' },
  { before: '격차를 좁히며 경쟁사를 따라잡았다.', after: '격차를 벌리며 경쟁사를 앞섰다.' },
];

export const ANTONYM_SHADOWED: MeaningPair[] = [
  { before: '매출이 30% 늘었다.', after: '매출이 30% 줄었다. 매출이 30% 늘었다.' },
  { before: '이 시스템의 처리 속도는 빠르다.', after: '이 시스템은 느리다. 이 시스템의 처리 속도는 빠르다.' },
];

export const MULTI_POLARITY_FLIPS: MeaningPair[] = [
  { before: '이 정책은 실효가 없다. 예산은 아직 확정되지 않았다.', after: '이 정책은 실효가 있다. 예산은 이미 확정되었다.' },
  { before: '검사 결과에 오류가 없습니다. 참석자들은 동의하지 않았다.', after: '검사 결과에 오류가 있습니다. 참석자들은 동의했다.' },
  { before: '그는 시험에 합격하지 못했다. 아이들은 밖에 나가지 못하게 했다.', after: '그는 시험에 합격했다. 아이들은 밖에 나가게 했다.' },
  { before: '이 방법은 한계가 있다. 저 방법도 한계가 있다.', after: '이 방법은 한계가 없다. 저 방법도 한계가 없다.' },
  { before: '첫째 안은 받아들이지 않았다. 둘째 안은 받아들였다.', after: '첫째 안은 받아들였다. 둘째 안은 받아들이지 않았다.' },
];

export const ANTONYM_SHORT_FLIPS: MeaningPair[] = [
  { before: '회의가 시작됐다.', after: '회의가 끝났다.' },
  { before: '수업이 시작된다.', after: '수업이 끝난다.' },
  { before: '사업은 성공했다.', after: '사업은 실패했다.' },
  { before: '그는 시험에 합격했다.', after: '그는 시험에 탈락했다.' },
  { before: '형은 대학에 합격했다.', after: '형은 대학에 불합격했다.' },
  { before: '우리 팀이 경기에서 이겼다.', after: '우리 팀이 경기에서 졌다.' },
  { before: '그는 결승에서 승리했다.', after: '그는 결승에서 패배했다.' },
  { before: '문이 활짝 열렸다.', after: '문이 활짝 닫혔다.' },
  { before: '계획이 승인됐다.', after: '계획이 거절됐다.' },
  { before: '예산안이 승인됐다.', after: '예산안이 반려됐다.' },
  { before: '인구가 늘어났다.', after: '인구가 줄어들었다.' },
  { before: '보고서가 나왔다. 회의가 시작됐다.', after: '보고서가 나왔다. 회의가 끝났다.' },
];

export const ANTONYM_SHORT_KEPT: MeaningPair[] = [
  { before: '회의 시작부터 끝까지 참석했다.', after: '회의 시작부터 끝까지 계속 참석했다.' },
  { before: '그는 끝까지 노력했다.', after: '그는 끝까지 계속 노력했다.' },
  { before: '사업이 성공적으로 시작됐다.', after: '사업이 순조롭게 시작됐다.' },
  { before: '시험에 합격할 때까지 공부했다.', after: '시험에 붙을 때까지 공부했다.' },
  { before: '문이 열려 있는 동안 기다렸다.', after: '문이 열린 동안 기다렸다.' },
  { before: '계획이 승인될 때까지 기다렸다.', after: '계획이 확정될 때까지 기다렸다.' },
  { before: '그는 문을 열었고 그녀는 창문을 닫았다.', after: '그녀는 창문을 닫았고 그는 문을 열었다.' },
  { before: '우리 팀이 이기고도 겸손했다.', after: '우리 팀이 승리하고도 겸손했다.' },
];

export const KOREAN_NUMBER_FLIPS: MeaningPair[] = [
  { before: '생산량은 두 배로 늘었다.', after: '생산량은 세 배로 늘었다.' },
  { before: '지원자는 두 사람이었다.', after: '지원자는 세 사람이었다.' },
  { before: '비용은 백만 원이었다.', after: '비용은 이백만 원이었다.' },
  { before: '참석자는 모두 열 명이었다.', after: '참석자는 모두 열두 명이었다.' },
  { before: '그는 세 번이나 떨어졌다.', after: '그는 두 번이나 떨어졌다.' },
  { before: '인구는 삼백만 명이었다.', after: '인구는 오백만 명이었다.' },
  { before: '그는 십 년을 일했다.', after: '그는 십오 년을 일했다.' },
];

export const KOREAN_NUMBER_KEPT: MeaningPair[] = [
  { before: '생산량은 2배로 늘었다.', after: '생산량은 두 배로 늘었다.' },
  { before: '비용은 100만 원이었다.', after: '비용은 백만 원이었다.' },
  { before: '그는 십 년을 일했다.', after: '그는 10년을 일했다.' },
  { before: '그는 한 번도 가지 않았다.', after: '그는 단 한 번도 가지 않았다.' },
  { before: '그는 열두 명을 초대했다.', after: '그는 12명을 초대했다.' },
  { before: '인구는 삼백만 명이었다.', after: '인구는 300만 명이었다.' },
];

export const ANTONYM_MANY_FLIPS: MeaningPair[] = [
  { before: '올해 방문객 수는 지난해보다 많아졌다.', after: '올해 방문객 수는 지난해보다 적어졌다.' },
  { before: '보관 중인 서류가 꾸준히 많아졌다.', after: '보관 중인 서류가 꾸준히 적어졌다.' },
  { before: '선택지가 많아진 탓에 결정이 늦어졌다.', after: '선택지가 적어진 탓에 결정이 늦어졌다.' },
  { before: '응모자가 많아지자 마감이 연장됐다.', after: '응모자가 적어지자 마감이 연장됐다.' },
  { before: '재고 물량이 많아졌다.', after: '재고 물량이 적어졌다.' },
  { before: '손님이 많아진 이후 매출이 올랐다.', after: '손님이 적어진 이후 매출이 올랐다.' },
];

export const ANTONYM_MANY_KEPT: MeaningPair[] = [
  { before: '방문객이 많아졌다.', after: '방문객이 크게 늘었다.' },
  { before: '적어진 재고를 보충했다.', after: '줄어든 재고를 보충했다.' },
  { before: '항목이 많고 설명은 짧다.', after: '항목이 많으며 설명은 짧다.' },
  { before: '사용자가 적어졌다.', after: '사용자 수가 줄었다.' },
  { before: '메모를 적어 두었다.', after: '메모해 두었다.' },
  { before: '많았던 자료를 정리했다.', after: '많던 자료를 정리했다.' },
];

export const ANTONYM_LONG_FLIPS: MeaningPair[] = [
  { before: '회의가 생각보다 길어졌다.', after: '회의가 생각보다 짧아졌다.' },
  { before: '준비 기간이 길어졌다.', after: '준비 기간이 짧아졌다.' },
  { before: '소설의 앞부분이 길어졌다.', after: '소설의 앞부분이 짧아졌다.' },
  { before: '대기 시간이 길어진 탓에 불만이 쌓였다.', after: '대기 시간이 짧아진 탓에 불만이 쌓였다.' },
  { before: '설명이 길어지자 청중이 지루해했다.', after: '설명이 짧아지자 청중이 지루해했다.' },
  { before: '해가 저물며 그림자가 길어졌다.', after: '해가 저물며 그림자가 짧아졌다.' },
];

export const ANTONYM_LONG_KEPT: MeaningPair[] = [
  { before: '회의가 길어졌다.', after: '회의가 늘어졌다.' },
  { before: '설명은 짧아졌다.', after: '설명이 짧아졌다.' },
  { before: '긴 글을 짧게 줄였다.', after: '긴 글을 짧게 요약했다.' },
  { before: '긴급 회의가 길어졌다.', after: '긴급 회의가 늘어졌다.' },
  { before: '길었던 설명을 짧게 고쳤다.', after: '길었던 설명을 짧게 다듬었다.' },
  { before: '원고는 길어졌고 분량은 늘어났다.', after: '원고는 길어졌고 분량도 늘어났다.' },
];

export const ANTONYM_STRONG_FLIPS: MeaningPair[] = [
  { before: '바람이 강해졌다.', after: '바람이 약해졌다.' },
  { before: '무더위가 강해졌다.', after: '무더위가 약해졌다.' },
  { before: '경쟁이 강해지자 가격을 낮췄다.', after: '경쟁이 약해지자 가격을 낮췄다.' },
  { before: '근거가 강해진 덕에 주장이 설득력을 얻었다.', after: '근거가 약해진 덕에 주장이 설득력을 얻었다.' },
  { before: '신호가 강해졌다.', after: '신호가 약해졌다.' },
  { before: '압력이 강해지고 있다.', after: '압력이 약해지고 있다.' },
];

export const ANTONYM_STRONG_KEPT: MeaningPair[] = [
  { before: '바람이 강해졌다.', after: '바람이 세게 불었다.' },
  { before: '영향이 약해졌다.', after: '영향이 줄었다.' },
  { before: '강한 저항이 약해졌다.', after: '강한 저항이 잦아들었다.' },
  { before: '약했던 근거가 강해졌다.', after: '약했던 근거가 단단해졌다.' },
  { before: '강한 압박을 견뎌 냈다.', after: '센 압박을 견뎌 냈다.' },
  { before: '목소리가 약해졌다.', after: '목소리가 작아졌다.' },
];

export const ANTONYM_WIDE_FLIPS: MeaningPair[] = [
  { before: '마음이 넓어졌다.', after: '마음이 좁아졌다.' },
  { before: '시야가 넓어졌다.', after: '시야가 좁아졌다.' },
  { before: '도로가 넓어졌다.', after: '도로가 좁아졌다.' },
  { before: '방이 넓어졌다.', after: '방이 좁아졌다.' },
  { before: '선택의 폭이 넓어졌다.', after: '선택의 폭이 좁아졌다.' },
  { before: '연봉 범위가 넓어졌다.', after: '연봉 범위가 좁아졌다.' },
];

export const ANTONYM_WIDE_KEPT: MeaningPair[] = [
  { before: '방이 넓어졌다.', after: '방이 한층 넓어졌다.' },
  { before: '마음이 좁아졌다.', after: '마음이 한층 좁아졌다.' },
  { before: '넓었던 방이 좁아졌다.', after: '좁았던 방이 좁아졌다.' },
  { before: '좁았던 방이 넓어졌다.', after: '넓었던 방이 넓어졌다.' },
  { before: '시야가 넓어졌다.', after: '시야가 더 넓어졌다.' },
  { before: '도로가 좁아졌다.', after: '도로가 더 좁아졌다.' },
];

export const ANTONYM_LIGHT_FLIPS: MeaningPair[] = [
  { before: '가방이 가벼워졌다.', after: '가방이 무거워졌다.' },
  { before: '짐이 가벼워졌다.', after: '짐이 무거워졌다.' },
  { before: '마음이 가벼워졌다.', after: '마음이 무거워졌다.' },
  { before: '문제가 가벼워졌다.', after: '문제가 무거워졌다.' },
  { before: '금속이 가벼워졌다.', after: '금속이 무거워졌다.' },
  { before: '상자가 가벼워졌다.', after: '상자가 무거워졌다.' },
];

export const ANTONYM_LIGHT_KEPT: MeaningPair[] = [
  { before: '가방이 가벼워졌다.', after: '가방이 한층 가벼워졌다.' },
  { before: '짐이 무거워졌다.', after: '짐이 한층 무거워졌다.' },
  { before: '가벼웠던 짐이 무거워졌다.', after: '무거웠던 짐이 무거워졌다.' },
  { before: '무거웠던 짐이 가벼워졌다.', after: '가벼웠던 짐이 가벼워졌다.' },
  { before: '마음이 가벼워졌다.', after: '마음이 한층 가벼워졌다.' },
  { before: '문제가 무거워졌다.', after: '문제가 한층 무거워졌다.' },
];

export const ANTONYM_DEEP_FLIPS: MeaningPair[] = [
  { before: '골이 깊어졌다.', after: '골이 얕아졌다.' },
  { before: '우물이 깊어졌다.', after: '우물이 얕아졌다.' },
  { before: '호수가 깊어졌다.', after: '호수가 얕아졌다.' },
  { before: '생각이 깊어졌다.', after: '생각이 얕아졌다.' },
  { before: '밤이 깊어졌다.', after: '밤이 얕아졌다.' },
  { before: '상처가 깊어졌다.', after: '상처가 얕아졌다.' },
];

export const ANTONYM_DEEP_KEPT: MeaningPair[] = [
  { before: '밤이 깊어졌다.', after: '밤이 한층 깊어졌다.' },
  { before: '호수가 얕아졌다.', after: '호수가 한층 얕아졌다.' },
  { before: '깊었던 호수가 얕아졌다.', after: '얕았던 호수가 얕아졌다.' },
  { before: '얕았던 호수가 깊어졌다.', after: '깊었던 호수가 깊어졌다.' },
  { before: '우물이 깊어졌다.', after: '우물이 더 깊어졌다.' },
  { before: '상처가 얕아졌다.', after: '상처가 한층 얕아졌다.' },
];

export const ANTONYM_NEAR_FLIPS: MeaningPair[] = [
  { before: '두 사람이 가까워졌다.', after: '두 사람이 멀어졌다.' },
  { before: '거리가 가까워졌다.', after: '거리가 멀어졌다.' },
  { before: '마음이 가까워졌다.', after: '마음이 멀어졌다.' },
  { before: '집과 학교가 가까워졌다.', after: '집과 학교가 멀어졌다.' },
  { before: '두 나라가 가까워졌다.', after: '두 나라가 멀어졌다.' },
  { before: '그와 내가 가까워졌다.', after: '그와 내가 멀어졌다.' },
];

export const ANTONYM_NEAR_KEPT: MeaningPair[] = [
  { before: '거리가 가까워졌다.', after: '거리가 한층 가까워졌다.' },
  { before: '마음이 멀어졌다.', after: '마음이 한층 멀어졌다.' },
  { before: '가까웠던 사이가 멀어졌다.', after: '멀었던 사이가 멀어졌다.' },
  { before: '멀었던 사이가 가까워졌다.', after: '가까웠던 사이가 가까워졌다.' },
  { before: '두 사람이 가까워졌다.', after: '두 사람이 더 가까워졌다.' },
  { before: '거리가 멀어졌다.', after: '거리가 한층 멀어졌다.' },
];

export const ANTONYM_HOT_FLIPS: MeaningPair[] = [
  { before: '방 안이 더워졌다.', after: '방 안이 추워졌다.' },
  { before: '날이 더워지자 아이들이 지쳤다.', after: '날이 추워지자 아이들이 지쳤다.' },
  { before: '여름이 더워진 탓에 사람들이 집에 머물렀다.', after: '여름이 추워진 탓에 사람들이 집에 머물렀다.' },
  { before: '그는 더운 방에서 일했다.', after: '그는 추운 방에서 일했다.' },
  { before: '밤이 더워지고 있다.', after: '밤이 추워지고 있다.' },
  { before: '작년 여름은 더웠다.', after: '작년 여름은 추웠다.' },
];

export const ANTONYM_HOT_KEPT: MeaningPair[] = [
  { before: '방이 더워졌다.', after: '방이 후텁지근해졌다.' },
  { before: '날이 추웠다.', after: '날이 쌀쌀했다.' },
  { before: '더운 날씨가 이어졌다.', after: '후텁지근한 날씨가 이어졌다.' },
  { before: '추운 바람이 불었다.', after: '찬 바람이 불었다.' },
  { before: '여름이 더워졌다.', after: '여름이 무더워졌다.' },
  { before: '겨울이 추워졌다.', after: '겨울이 매서워졌다.' },
];

export const ANTONYM_BRIGHT_FLIPS: MeaningPair[] = [
  { before: '방이 밝아졌다.', after: '방이 어두워졌다.' },
  { before: '화면이 밝아지자 눈이 부셨다.', after: '화면이 어두워지자 눈이 부셨다.' },
  { before: '며칠 새 날이 밝아졌다.', after: '며칠 새 날이 어두워졌다.' },
  { before: '밝은 방에서 책을 읽었다.', after: '어두운 방에서 책을 읽었다.' },
  { before: '밝아지고 있는 골목이 환했다.', after: '어두워지고 있는 골목이 환했다.' },
  { before: '그날은 밝았다.', after: '그날은 어두웠다.' },
];

export const ANTONYM_BRIGHT_KEPT: MeaningPair[] = [
  { before: '방이 밝아졌다.', after: '방이 환해졌다.' },
  { before: '날이 어두워졌다.', after: '날이 저물었다.' },
  { before: '밝은 하늘 아래 사진을 찍었다.', after: '환한 하늘 아래 사진을 찍었다.' },
  { before: '어두운 골목이 무서웠다.', after: '깜깜한 골목이 무서웠다.' },
  { before: '화면이 밝아졌다.', after: '화면이 선명해졌다.' },
  { before: '밝았던 방 사진을 정리했다.', after: '환했던 방 사진을 정리했다.' },
];

export const ANTONYM_EASY_FLIPS: MeaningPair[] = [
  { before: '문제가 쉬워졌다.', after: '문제가 어려워졌다.' },
  { before: '길이 쉬워지자 초보자도 따라왔다.', after: '길이 어려워지자 초보자도 따라왔다.' },
  { before: '쉬운 문제부터 풀었다.', after: '어려운 문제부터 풀었다.' },
  { before: '일이 쉬워지고 있다.', after: '일이 어려워지고 있다.' },
  { before: '시험이 쉬웠던 탓에 점수가 고르게 나왔다.', after: '시험이 어려웠던 탓에 점수가 고르게 나왔다.' },
  { before: '그는 쉬운 길을 골랐다.', after: '그는 어려운 길을 골랐다.' },
];

export const ANTONYM_EASY_KEPT: MeaningPair[] = [
  { before: '문제가 쉬워졌다.', after: '문제가 수월해졌다.' },
  { before: '일이 어려워졌다.', after: '일이 버거워졌다.' },
  { before: '쉬운 설명을 골랐다.', after: '간단한 설명을 골랐다.' },
  { before: '어려운 결정을 내렸다.', after: '힘든 결정을 내렸다.' },
  { before: '시험이 쉬웠다.', after: '시험이 만만했다.' },
  { before: '길이 어려웠다.', after: '길이 험했다.' },
];

export const MULTI_POLARITY_KEPT: MeaningPair[] = [
  { before: '이 정책은 실효가 없다. 예산은 아직 확정되지 않았다.', after: '이 정책은 실효가 없다. 예산은 아직 확정되지 않았다.' },
  { before: '그는 가지 못했다. 오늘은 비가 온다.', after: '그는 끝내 가지 못했다. 오늘은 비가 온다.' },
  { before: '예외가 없습니다. 문제없이 작동합니다.', after: '예외가 없다. 문제없이 작동한다.' },
  { before: '매출이 늘었다. 비용은 줄었다.', after: '매출은 늘었다. 비용은 줄었다.' },
];
