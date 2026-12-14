import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const idsOf = (text: string, genre: '일반' | '메일' | '보고서' | '논문' = '일반') =>
  analyze(text, genre).spans.map((span) => span.ruleId);

describe('E-11 추상 변화 동사에 제고와 확산시키기', () => {
  it('물류 효율을 제고하는 중장기 과제를 E-11로 짚는다', () => {
    expect(idsOf('스마트 항만 전환을 추진하여 중장기 물류 효율을 제고하는 동시에 처우를 개선한다.', '보고서')).toContain('E-11');
  });

  it('교육을 전국적으로 확산시키겠다는 방침을 E-11로 짚는다', () => {
    expect(idsOf('학생 참여형 우주 교육을 전국적으로 확산시키겠다는 방침이다.', '보고서')).toContain('E-11');
    expect(idsOf('항일운동을 크게 확산시키는 계기가 되었다.', '보고서')).toContain('E-11');
    expect(idsOf('민간이 시장에서 기술을 빠르게 확산시키도록 역할을 나눈다.', '일반')).toContain('E-11');
  });

  it('인터넷이 확산되면서 같은 자연스러운 확산은 E-11로 짚지 않는다', () => {
    expect(idsOf('인터넷이 확산되면서 이용자가 늘었고 문화가 확산되면서 생활이 바뀌었다.', '일반')).not.toContain('E-11');
    expect(idsOf('유성영화가 세계적으로 확산되던 시기였으나 조선영화계는 어려움을 겪었다.', '일반')).not.toContain('E-11');
  });

  it('메일에서는 제고와 확산시키기도 E-11로 짚지 않는다', () => {
    expect(idsOf('업무 효율을 제고할 수 있도록 자료를 정리해 보내드립니다.', '메일')).not.toContain('E-11');
    expect(idsOf('교육 자료를 전국적으로 확산시킬 수 있도록 협조해 주시기 바랍니다.', '메일')).not.toContain('E-11');
  });
});
