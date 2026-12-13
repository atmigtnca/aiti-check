import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const e3Texts = (text: string, genre: '일반' | '보고서' | '메일' = '일반'): string[] =>
  analyze(text, genre)
    .spans.filter((span) => span.ruleId === 'E-3')
    .map((span) => span.text);

describe('해법 상투구 E-3의 공고형 종결 제외', () => {
  it('할 방침으로 알리는 구체 행동은 해법 상투구로 세지 않는다', () => {
    expect(e3Texts('복지부는 보조기기 국산화 지원을 강화할 방침이다.', '일반')).toEqual([]);
    expect(e3Texts('정부는 예산 지원을 확대할 방침이다.', '보고서')).toEqual([]);
  });

  it('하기로 정한 구체 행동은 해법 상투구로 세지 않는다', () => {
    expect(e3Texts('정부는 예산 지원을 확대하기로 했다.', '보고서')).toEqual([]);
    expect(e3Texts('대책을 마련하기로 하였다.', '메일')).toEqual([]);
  });

  it('당위 요구와 구체 행동 진행은 그대로 짚는다', () => {
    expect(e3Texts('지원을 강화해야 한다.', '보고서')).toEqual(['지원을 강화']);
    expect(e3Texts('접근이 필요하다.', '보고서')).toEqual(['접근이 필요하']);
    expect(e3Texts('학교 밖 청소년 지원을 확대하는데 센터를 늘린다.', '보고서')[0]).toContain('지원을 확대');
    expect(e3Texts('소득지원을 확대하고 돌봄보장을 강화하겠습니다.', '메일')[0]).toContain('지원을 확대');
    expect(e3Texts('물가 안정 대책이 요구된다.', '보고서')[0]).toContain('대책이 요구된');
    expect(e3Texts('정부는 지원을 강화할 계획이다.', '보고서')[0]).toContain('지원을 강화');
  });
});
