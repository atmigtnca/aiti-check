import { analyze } from '../src/engine/pipeline';

const UNIFORM_DIVERSE =
  '아침 안개가 강을 감싸고 햇살이 물가를 비추었다. 노인은 낡은 의자에 앉아 신문을 넘겼다. 아이들은 운동장에서 공을 차며 크게 웃었다. 부엌에서는 김이 모락모락 피어오르고 있었다. 자전거는 언덕을 오르며 바퀴가 삐걱거렸다. 골목 끝 분식집에서는 고소한 냄새가 흘러나왔다.';
const VARIED =
  '그는 산에 갔다. 비가 많이 와서 길이 질척거렸고 바람도 거셌지만 그는 끝까지 올랐다. 정상에 닿자 구름이 걷히며 넓은 골짜기가 한눈에 보였다. 그는 사진을 찍었다.';
const UNIFORM_REPETITIVE = '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다. 그는 웃습니다. 그는 섭니다.';

describe('문장 길이 균일성 점수', () => {
  it('길이가 고르고 낱말이 겹치지 않으면 균일성 스팬을 더한다', () => {
    const r = analyze(UNIFORM_DIVERSE);
    const span = r.spans.find((s) => s.ruleId === 'M-UNIFORM');
    expect(span).toBeDefined();
    expect(span?.weight).toBe(2);
    expect(span?.text).toContain('운동장에서');
  });

  it('문장 길이가 다양하면 균일성 스팬을 더하지 않는다', () => {
    const r = analyze(VARIED);
    expect(r.spans.some((s) => s.ruleId === 'M-UNIFORM')).toBe(false);
  });

  it('길이가 고르지만 같은 낱말이 되풀이되면 균일성 스팬을 더하지 않는다', () => {
    const r = analyze(UNIFORM_REPETITIVE);
    expect(r.spans.some((s) => s.ruleId === 'M-UNIFORM')).toBe(false);
  });
});
