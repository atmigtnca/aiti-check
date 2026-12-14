import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' = '일반') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('구호·마무리 변형 확장', () => {
  it('"목소리에 귀 기울이며"로 다짐을 잇는 문장을 A-37로 짚는다', () => {
    expect(idsOf('정부는 국민의 목소리에 귀 기울이며 책임을 다하겠습니다.', '메일')).toContain('A-37');
    expect(idsOf('정책 현장의 목소리에 귀 기울이며 소통하는 행정을 실천하겠습니다.', '메일')).toContain('A-37');
  });

  it('구체적인 청취와 사과 문장의 "귀 기울이"는 A-37로 짚지 않는다', () => {
    expect(idsOf('일선의 고충에 귀 기울이고 면담 일정을 잡았다.', '메일')).not.toContain('A-37');
    expect(idsOf('여러분의 말씀에 충분히 귀 기울이지 못했고 후속 조치가 늦었습니다.', '메일')).not.toContain(
      'A-37',
    );
  });

  it('"만들어 가겠습니다" 다짐을 A-36으로 짚는다', () => {
    expect(idsOf('국민 여러분과 함께하는 정책을 만들어 가겠습니다.', '메일')).toContain('A-36');
    expect(idsOf('의료계와 함께 우리 의료의 밝은 미래를 만들어 가겠습니다.', '메일')).toContain('A-36');
  });

  it('이미 만든 구체적인 것을 적은 문장은 A-36으로 짚지 않는다', () => {
    expect(idsOf('주민이 직접 만들어 가는 축제가 다섯 해째 이어지고 있다.')).not.toContain('A-36');
    expect(idsOf('팀이 만든 보고서를 회의 자료로 배포했다.', '메일')).not.toContain('A-36');
  });

  it('"그치지 않고" 뒤에 쉼표로 잇는 범위 확장을 A-28로 짚는다', () => {
    expect(idsOf('논의에 그치지 않고, 예산안까지 확정했다.')).toContain('A-28');
    expect(idsOf('비교하는 데 그치지 않고, 기관별 목적이 어떻게 반영됐는지 살폈다.')).toContain('A-28');
  });

  it('쉼표 없이 일상 동사로 잇는 "그치지 않고"는 A-28로 짚지 않는다', () => {
    expect(idsOf('이론에 그치지 않고 직접 위성을 만들고 검증했다.')).not.toContain('A-28');
    expect(idsOf('그는 그치지 않고 달렸다. 결승선이 보였다.')).not.toContain('A-28');
  });
});
