import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const TARGETS: readonly string[] = [
  '이번 조치는 일회성에 그치지 않는다.',
  '이론에 그치지 않았다. 직접 검증했다.',
  '단순한 기상 관측에 그치지 않았다.',
  '말씀에 그치지 않겠습니다.',
  '단순히 지식을 전달하는 데 그치지 않습니다.',
  '단순히 보는 데 그치지 않고 현장에서 직접 만져 본다.',
  '단순히 읽는 데 그치지 않았다. 장부를 넘겼다.',
];

const HUMAN: readonly string[] = [
  '그는 밥을 먹고 그치지 않았다. 식탁을 치웠다.',
  '비가 그치지 않았다. 창문을 닫았다.',
  '그는 그치지 않고 달렸다. 결승선이 보였다.',
  '단순히 두 배로 늘었다. 매출이 올랐다.',
  '그치지 않는 열정으로 일했다. 동료들이 따랐다.',
  '작업은 중단되지 않고 이어졌다. 회의가 길어졌다.',
  '지원에 그치지 않고 자립을 돕는 프로그램을 만들었다.',
  '이론에 그치지 않고 직접 위성을 만들고 검증했다.',
];

const idsOf = (text: string) => analyze(text).spans.map((span) => span.ruleId);

describe('"에 그치지 않고" 범위 확장', () => {
  it('단순히 없이 유한 종결로 쓴 범위 확장 일곱 문장을 A-28로 짚는다', () => {
    const missed = TARGETS.filter((text) => !idsOf(text).includes('A-28'));
    expect(missed).toEqual([]);
  });

  it('실제로 멈춤을 적은 문장은 A-28로 짚지 않는다', () => {
    for (const text of HUMAN) expect(idsOf(text), text).not.toContain('A-28');
  });

  it('"그치지 않았다"와 "그치지 않겠습니다" 종결도 A-28로 짚는다', () => {
    expect(idsOf('단순한 기상 관측에 그치지 않았다.')).toContain('A-28');
    expect(idsOf('말씀에 그치지 않겠습니다.')).toContain('A-28');
  });

  it('"그는 그치지 않고 달렸다"는 A-28로 짚지 않는다', () => {
    expect(idsOf('그는 그치지 않고 달렸다. 결승선이 보였다.')).not.toContain('A-28');
  });
});
