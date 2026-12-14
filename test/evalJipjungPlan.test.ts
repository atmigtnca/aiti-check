import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const a36 = (text: string) => analyze(text, '보고서').spans.filter((s) => s.ruleId === 'A-36');

describe('A-36 집중할 계획 예고', () => {
  it('정책적 역량을 집중할 계획이라고 강조한 문장을 짚는다', () => {
    expect(a36('정부는 기술 개발에 정책적 역량을 집중할 계획이라고 강조했다.')).toHaveLength(1);
  });

  it('목적격 없이 집중할 계획만 말하면 짚지 않는다', () => {
    expect(a36('팀은 이 일에 집중할 계획이다.')).toHaveLength(0);
  });

  it('이미 집중한 일을 적으면 짚지 않는다', () => {
    expect(a36('정부는 정책적 역량을 집중했다.')).toHaveLength(0);
  });
});
