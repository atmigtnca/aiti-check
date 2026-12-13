import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const c11 = (text: string) => analyze(text, '일반').spans.filter((s) => s.ruleId === 'C-11');

describe('C-11 연결어미 쉼표에서 이고 쉼표 제외', () => {
  it('명사 열거를 잇는 "이고,"는 몇 번이어도 세지 않는다', () => {
    expect(c11('도엽은 목판 121매이고, 제책은 실로 꿰매는 방식이고, 표지는 종이로 싸는 구조이고, 끝내 한 권이 되었다.')).toHaveLength(0);
    expect(c11('이웃이고, 아버지이고, 자랑스러운 아들인 그는 스스로를 먼저 돌아봤다.')).toHaveLength(0);
    expect(c11('수사가 진행 중이고, 전말은 아직 미궁이고, 지켜보는 시선은 싸늘했다.')).toHaveLength(0);
  });

  it('"이"로 끝나는 어간 뒤 "고,"도 세지 않는다', () => {
    expect(c11('성과를 높이고, 비용을 줄이고, 압력을 쌓이고, 마침내 기준을 넘겼다.')).toHaveLength(0);
    expect(c11('모습을 보이고, 비용을 줄이고, 열기를 높이고, 현장을 나섰다.')).toHaveLength(0);
  });

  it('"이고,"를 빼고 나면 문턱 아래로 떨어져 걸지 않는다', () => {
    expect(c11('121매이고, 방식이고, 구조이고, 짐을 풀고, 씻으며, 해가 졌다.')).toHaveLength(0);
  });

  it('섞인 글에서는 "이고,"를 빼고 병렬 연결어미 쉼표만 문턱을 넘을 때 센다', () => {
    const text = '121매이고, 짐을 풀고, 씻으며, 저녁을 차리고, 해가 졌는데, 하루가 끝났다.';
    expect(c11(text).map((s) => text.slice(s.start, s.end))).toEqual(['풀고,', '으며,', '리고,']);
  });

  it('"이며,"는 종전대로 세고 "이고,"만 뺀 뒤 여섯 번이면 S1이다', () => {
    const hits = c11('121매이고, 짐을 풀고, 씻으며, 저녁을 차리고, 방식이고, 이야기를 나누고, 웃으며, 숨을 돌리고, 끝났다.');
    expect(hits).toHaveLength(6);
    expect(hits.every((s) => s.severity === 'S1')).toBe(true);
    const withCopula = c11('것이며, 짐을 풀고, 씻으며, 해가 졌다.');
    expect(withCopula.map((s) => s.text)).toEqual(['이며,', '풀고,', '으며,']);
  });
});
