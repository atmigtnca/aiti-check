import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const SHORT_AI_PROSE = [
  '디지털 전환은 선택이 아닌 필수가 되었습니다. 기업들은 앞다투어 새로운 기술을 도입하고 있으며, 이는 업무 효율성을 크게 향상시켰습니다. 이를 통해 조직 문화도 변화하고 있습니다.',
  '스타트업에게 데이터 활용 능력은 더 이상 선택 사항이 아닙니다. 데이터 기반 의사결정은 실패 가능성을 낮추고 성장을 가속화합니다. 이러한 점에서 데이터 리터러시 교육이 필요합니다.',
  '여행은 새로운 경험을 통해 시야를 넓혀 줍니다. 낯선 문화를 접하면서 우리는 다양한 관점을 배울 수 있습니다. 무엇보다 여행은 잊지 못할 추억을 만들어 줍니다.',
  '건강한 식습관은 우리 삶에 매우 중요한 역할을 합니다. 균형 잡힌 식단을 통해 우리는 더 나은 컨디션을 유지할 수 있습니다. 또한 규칙적인 운동은 면역력 향상에 도움을 줍니다.',
  '결론적으로 커뮤니케이션은 팀워크의 핵심입니다. 좋은 소통은 갈등을 줄이는 데 도움을 줍니다. 따라서 팀원 간의 원활한 소통이 중요합니다.',
  '여행지에서의 경험은 일상으로 돌아온 뒤에도 오래 남습니다. 현지 시장을 걷다 보면 그 도시의 결이 보입니다. 이런 경험은 삶의 관점을 넓혀 줍니다.',
];

const HUMAN_PROSE = [
  '어제 저녁에 냉장고를 열어 보니 남은 게 달걀 두 개뿐이었다. 그래서 그냥 계란말이를 했다. 간을 조금 세게 했더니 밥 없이도 괜찮았다.',
  '회사 근처에 새로 생긴 국숫집에 다녀왔다. 점심시간에 줄이 길어서 20분쯤 기다렸는데, 그만한 값은 했다. 국물이 진하고 면이 두툼했다.',
  '버스를 놓쳐서 걸어서 갔다. 30분쯤 걸렸고 신발이 젖었다. 도착하니 모임은 이미 시작했고, 나는 조용히 뒷자리에 앉았다.',
  '내 방 책상 위에는 삼 년 된 노트북이 있다. 팬 소리가 커서 이어폰 없이는 영상을 못 본다. 그래도 이걸로 논문을 다 썼으니 버리기가 아깝다.',
];

describe('짧은 AI 글에서 놓치던 상투 표현', () => {
  it('짧은 AI 글 여섯 편 모두에서 걸린 곳을 하나 이상 찾는다', () => {
    const missed = SHORT_AI_PROSE.filter((text) => analyze(text).spans.length === 0);
    expect(missed).toEqual([]);
  });

  it('사람이 쓴 짧은 글 네 편에는 걸린 곳이 없다', () => {
    const flagged = HUMAN_PROSE.flatMap((text) => analyze(text).spans.map((span) => `${span.ruleId}:${span.text}`));
    expect(flagged).toEqual([]);
  });

  it('"선택이 아닌 필수"와 "더 이상 선택 사항이 아닙니다"를 짚는다', () => {
    const first = analyze('디지털 전환은 선택이 아닌 필수가 되었습니다.');
    expect(first.spans.map((span) => span.ruleId)).toContain('A-23');
    const second = analyze('이제 보안은 더 이상 선택 사항이 아닙니다.');
    expect(second.spans.map((span) => span.ruleId)).toContain('A-23');
  });

  it('여행 글의 마무리 상투구를 짚는다', () => {
    const result = analyze('여행은 시야를 넓혀 주고, 오래도록 잊지 못할 추억을 남깁니다.');
    expect(result.spans.filter((span) => span.ruleId === 'A-24').map((span) => span.text)).toEqual(['시야를 넓혀', '잊지 못할 추억']);
  });

  it('"가속화합니다"를 동사 전체로 짚는다', () => {
    const result = analyze('데이터 기반 의사결정은 성장을 가속화합니다.');
    expect(result.spans.find((span) => span.ruleId === 'E-11')?.text).toBe('가속화합니다');
  });

  it('일상에서 쓰는 선택·속도 표현은 걸리지 않는다', () => {
    expect(analyze('이번 행사 참석은 선택이다.').spans.map((span) => span.ruleId)).not.toContain('A-23');
    expect(analyze('버스가 속도를 높였다.').spans.map((span) => span.ruleId)).not.toContain('E-11');
    expect(analyze('창밖 풍경이 눈에 넓게 들어왔다.').spans.map((span) => span.ruleId)).not.toContain('A-24');
  });
});
