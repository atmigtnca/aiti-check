import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const hitsOf = (text: string, ruleId: string): number =>
  analyze(text).spans.filter((span) => span.ruleId === ruleId).length;

describe('문장 시작 판정이 여는 기호 뒤에도 문장 시작을 셈', () => {
  it('괄호로 시작하는 문장의 D-12를 짚는다', () => {
    expect(hitsOf('자료는 모았다. (물론 한계는 남아 있습니다.) 다음 절이다.', 'D-12')).toBe(1);
    expect(hitsOf('자료는 모았다. [물론 한계는 남아 있습니다.] 다음 절이다.', 'D-12')).toBe(1);
    expect(hitsOf('(물론 한계는 남아 있습니다.) 자료는 더 모아야 합니다.', 'D-12')).toBe(1);
  });

  it('닫는 인용으로 끝난 문장 다음의 D-12를 짚는다', () => {
    expect(hitsOf('그는 "자료를 봤다." 물론 한계는 남아 있습니다.', 'D-12')).toBe(1);
  });

  it('긴 줄표 뒤에 시작하는 문장의 D-12를 짚는다', () => {
    expect(hitsOf('자료는 모았다. — 물론 한계는 남아 있습니다. 다음 절이다.', 'D-12')).toBe(1);
  });

  it('괄호를 낀 E-4 세 문장을 세어 짚는다', () => {
    expect(hitsOf('회의는 끝났다. (이를 통해 비용을 줄였다.) 이를 통해 속도를 높였다. 이를 통해 팀을 꾸렸다.', 'E-4')).toBe(3);
    expect(hitsOf('회의는 끝났다. 이를 통해 비용을 줄였다. (이를 통해 속도를 높였다.) 이를 통해 팀을 꾸렸다.', 'E-4')).toBe(3);
  });

  it('글 뒤쪽 괄호 문장의 D-11을 짚는다', () => {
    const filler = '자료를 모았다. 결과를 정리했다. 일정은 다음과 같다. 예산은 확정됐다. ';
    expect(hitsOf(filler + '(향후 추진 방향은 단계적으로 정한다.) 앞으로도 일정은 공유할 것이다.', 'D-11')).toBe(2);
  });

  it('문장 중간 괄호의 D-12는 짚지 않는다', () => {
    expect(hitsOf('그는 (물론 한계는 남아 있습니다)라고 말했다. 자료는 더 모아야 합니다.', 'D-12')).toBe(0);
    expect(hitsOf('그는 물론 한계는 남아 있습니다는 말을 남겼다. 자료는 더 모아야 합니다.', 'D-12')).toBe(0);
  });
});
