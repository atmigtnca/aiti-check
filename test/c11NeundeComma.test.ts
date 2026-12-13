import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const c11 = (text: string) => analyze(text, '일반').spans.filter((s) => s.ruleId === 'C-11');

describe('C-11 연결어미 쉼표', () => {
  it('배경 연결어미 "는데," 쉼표는 몇 번이어도 세지 않는다', () => {
    expect(c11('오랜만에 찾았는데, 반갑게 맞았는데, 다음을 기약했는데, 돌아오는 길에 비가 왔는데, 우산을 폈는데, 집에 도착했다.')).toHaveLength(0);
    expect(c11('버스가 늦었는데, 기다렸는데, 사람들은 지쳤는데, 해가 졌는데, 끝내 오지 않았다.')).toHaveLength(0);
    expect(c11('회의는 길었는데, 결론이 났는데, 모두 고개를 끄덕였는데, 자리를 떴는데, 해가 저물었다.')).toHaveLength(0);
  });

  it('"있는데,"와 "었는데,"와 "였는데,"도 배경 연결로 보지 않는다', () => {
    expect(c11('자리가 있는데, 앉을 곳이 마땅치 않았는데, 서서 기다렸는데, 한참 뒤에 빈자리가 났는데, 겨우 앉았다.')).toHaveLength(0);
    expect(c11('날이 더웠는데, 그늘은 없었는데, 땀이 흘렀는데, 바람이 불었는데, 그제야 숨이 트였다.')).toHaveLength(0);
  });

  it('병렬 연결어미 쉼표는 세 번부터 세되 첫 적중은 빼고 여섯 번이어도 S2이다', () => {
    const three = c11('하고, 먹으며, 자지만, 끝.');
    expect(three).toHaveLength(2);
    expect(three.every((s) => s.severity === 'S2')).toBe(true);
    const six = c11('하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 끝.');
    expect(six).toHaveLength(5);
    expect(six.every((s) => s.severity === 'S2')).toBe(true);
  });

  it('섞인 글에서는 병렬 연결어미 쉼표만 세어 문턱을 넘을 때만 건다', () => {
    expect(c11('집에 왔는데, 짐을 풀고, 씻으며, 앉았는데, 해가 졌는데, 하루가 끝났다.')).toHaveLength(0);
    const text = '집에 왔는데, 짐을 풀고, 씻으며, 저녁을 차리고, 앉았는데, 해가 졌는데, 하루가 끝났다.';
    expect(c11(text).map((s) => text.slice(s.start, s.end))).toEqual(['으며,', '리고,']);
  });

  it('"는데,"를 뺀 연결어미 쉼표가 여섯 번이면 첫 적중을 빼고 S2로 센다', () => {
    const hits = c11('오랜만에 찾았는데, 짐을 풀고, 씻으며, 저녁을 차리고, 이야기를 나누고, 웃으며, 숨을 돌리고, 해가 졌는데, 헤어졌다.');
    expect(hits).toHaveLength(5);
    expect(hits.every((s) => s.severity === 'S2')).toBe(true);
  });
});
