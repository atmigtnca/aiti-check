import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' = '메일') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('흔들림 없이 다짐을 A-37로 짚음', () => {
  it('"흔들림 없이 나아가겠습니다" 문장을 A-37로 짚는다', () => {
    expect(idsOf('건강과 안전을 지키는 일을 가치로 삼아 흔들림 없이 나아가겠습니다.')).toContain('A-37');
    expect(idsOf('흔들림없이 나아가겠습니다.')).toContain('A-37');
  });

  it('"흔들림 없이 작동하고 있음을 보여 드리겠습니다" 문장을 A-37로 짚는다', () => {
    expect(idsOf('법치주의가 흔들림 없이 작동하고 있음을 분명히 보여 드리겠습니다.')).toContain('A-37');
  });

  it('"흔들림 없이 임해 주시기 바랍니다" 문장을 A-37로 짚는다', () => {
    expect(idsOf('맡은 업무에 흔들림 없이 임해 주시기 바랍니다.')).toContain('A-37');
  });

  it('구체적인 장면을 적는 흔들림 없이 문장은 A-37로 짚지 않는다', () => {
    expect(idsOf('바람이 흔들림 없이 불어 나뭇잎이 가볍게 떨렸다.')).not.toContain('A-37');
    expect(idsOf('흔들림 없이 걷는 법을 매일 연습했다.')).not.toContain('A-37');
    expect(idsOf('기둥이 흔들림 없이 서 있어 벽이 무너지지 않았다.')).not.toContain('A-37');
  });
});
