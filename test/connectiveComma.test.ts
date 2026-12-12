import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const connWarnings = (text: string) => analyze(text).warnings.filter((warning) => warning.id === 'M-CONN-COMMA');

describe('연결어미 뒤 쉼표 경고', () => {
  it('두 항목을 잇는 쉼표 한두 번으로는 경고하지 않는다', () => {
    const text = '회의록은 내가 정리했다. 결정한 것은 세 가지다. 예산은 3분기로 넘기고, 인력은 두 명 늘리고, 일정은 2주 미룬다.';
    expect(connWarnings(text)).toEqual([]);
  });

  it('세 번 이상 쉼표를 붙이면 비율과 함께 경고한다', () => {
    const text = '보고서에는 배경을 적고, 목적을 적고, 범위를 적고, 일정을 적는다. 검토는 다음 주에 한다.';
    const [warning] = connWarnings(text);
    expect(warning).toMatchObject({ id: 'M-CONN-COMMA', value: 1 });
    expect(warning?.message).toContain('연결어미 3개 중 3개');
  });

  it('쉼표가 붙은 연결어미가 둘이고 비율이 낮으면 경고하지 않는다', () => {
    const text = '자료를 모으고, 표로 정리했다. 검토는 다음 주에 한다.';
    expect(connWarnings(text)).toEqual([]);
  });

  it('연결어미가 없거나 쉼표가 없으면 경고하지 않는다', () => {
    expect(connWarnings('예산은 넘기고 인력은 늘린다.')).toEqual([]);
    expect(connWarnings('비용이 낮다. 속도가 빠르다. 안정적이다.')).toEqual([]);
  });
});
