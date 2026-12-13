import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const CAUGHT: readonly (readonly [string, string, string])[] = [
  ['A-28', '단순히 지식을 전달하는 데 그치지 않습니다.', '단순히 지식을 전달하는 데 그치지 않습니다'],
  ['A-29', '작은 습관이 쌓여 큰 변화를 만들어 냅니다.', '작은 습관이 쌓여 큰 변화를 만들어 냅니다'],
  ['A-30', '이번 협약은 지역 경제 활성화에 기여할 것으로 기대됩니다.', '기여할 것으로 기대됩니다'],
  ['A-31', '우리 모두의 관심과 참여가 필요한 시점입니다.', '참여가 필요한 시점'],
  ['A-32', '여행이 주는 의미는 바로 여기에 있습니다.', '의미는 바로 여기에'],
  ['A-33', '디지털 전환은 더 이상 선택이 아닌 생존을 위한 과제입니다.', '더 이상 선택이 아닌'],
];

const HUMAN: readonly string[] = [
  '지원에 그치지 않고 자립을 돕는 프로그램을 만들었다.',
  '작은 공사가 끝나고 큰 공사가 시작됐다.',
  '내일 비가 올 것으로 예상됩니다.',
  '대응이 늦어 피해가 커졌다.',
  '가치가 바로 드러난 사례는 드물었다.',
  '이 옵션은 선택이 아닌 의무다.',
];

const idsOf = (text: string, genre?: '일반' | '보고서' | '논문' | '메일') =>
  analyze(text, genre ?? '일반').spans.map((span) => span.ruleId);

describe('마무리 상투구 검사', () => {
  it('범위 확장·격언·전망·시점·자기 지시·선택 강조를 각각 짚는다', () => {
    for (const [id, text, matched] of CAUGHT) {
      const spans = analyze(text).spans.filter((span) => span.ruleId === id);
      expect(spans, text).toHaveLength(1);
      expect(spans[0]!.text, text).toBe(matched);
    }
  });

  it('같은 표현이 아닌 일상 문장은 짚지 않는다', () => {
    for (const text of HUMAN) {
      expect(idsOf(text).filter((id) => /^A-(28|29|30|31|32|33)$/.test(id)), text).toEqual([]);
    }
  });

  it('보고서와 논문에서는 단발 전망 공식을 건너뛴다', () => {
    const text = '이번 협약은 지역 경제 활성화에 기여할 것으로 기대됩니다.';
    expect(idsOf(text, '일반')).toContain('A-30');
    expect(idsOf(text, '보고서')).not.toContain('A-30');
    expect(idsOf(text, '논문')).not.toContain('A-30');
  });

  it('여러 문장이 이어지면 걸린 곳마다 한 번씩 센다', () => {
    const text =
      '작은 노력이 모여 큰 성과를 이룹니다. 작은 습관이 쌓여 큰 변화를 만듭니다. 여행의 의미는 바로 여기에 있습니다.';
    const ids = idsOf(text);
    expect(ids.filter((id) => id === 'A-29')).toHaveLength(2);
    expect(ids.filter((id) => id === 'A-32')).toHaveLength(1);
  });
});

describe('선택 강조의 경계', () => {
  it('"선택이 아닌 필수"는 다른 규칙이 맡고 A-33은 짚지 않는다', () => {
    expect(idsOf('데이터는 이제 선택이 아닌 필수다.')).not.toContain('A-33');
  });

  it('문장 끝에서 선택을 부정하면 A-33으로 짚는다', () => {
    expect(idsOf('재택근무는 더 이상 선택 사항이 아닙니다.')).toContain('A-33');
  });
});
