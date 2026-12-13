import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const hitsOf = (text: string, genre: '보고서' | '논문' | '일반' | '메일', ruleId: string) =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => [span.ruleId, span.severity, span.weight]);

describe('밑거름·구호 예고의 무게', () => {
  it('밑거름이 될 것입니다 예고는 한 번이면 S1으로 셈', () => {
    expect(hitsOf('이번 교육은 다음 단계를 준비하는 밑거름이 될 것입니다.', '보고서', 'A-35')).toEqual([['A-35', 'S1', 6]]);
  });

  it('기반을 마련하고자 한다 예고도 한 번이면 S1으로 셈', () => {
    expect(hitsOf('본 사업은 음성 데이터를 수집해 방언 분포 지도의 기반을 마련하고자 한다.', '논문', 'A-36')).toEqual([
      ['A-36', 'S1', 6],
    ]);
  });

  it('구호 예고가 두 번 걸리면 두 번 다 S1으로 셈', () => {
    expect(
      hitsOf('계기를 마련할 계획이다. 농가 소득 증대 방안을 마련하고자 간담회를 연다.', '보고서', 'A-36'),
    ).toEqual([
      ['A-36', 'S1', 6],
      ['A-36', 'S1', 6],
    ]);
  });
});
