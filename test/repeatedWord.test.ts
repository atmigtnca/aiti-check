import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_PROSE } from './qualityCorpus';

const repeatWarnings = (text: string) => analyze(text).warnings.filter((warning) => warning.id === 'M-REPEAT-WORD');

describe('같은 말 되풀이 경고', () => {
  it('한 문단에서 같은 말이 세 문장에 걸쳐 되풀이되면 이름과 횟수를 경고한다', () => {
    const text =
      '현대 사회에서 스트레스는 피할 수 없는 문제이다. 많은 사람들이 다양한 방법으로 스트레스를 해소하고 있다. 운동은 스트레스를 줄이는 데 매우 효과적이다.';
    const [warning] = repeatWarnings(text);
    expect(warning?.value).toBe(3);
    expect(warning?.name).toBe('같은 말 되풀이');
    expect(warning?.message).toContain('"스트레스"');
    expect(warning?.message).toContain('지시어나 구체적인 예로 바꿉니다');
  });

  it('조사가 달라도 같은 말로 세고 연달아 가장 길게 되풀이된 말을 고른다', () => {
    const text = '예산은 모자란다. 정책은 길다. 정책을 고친다. 정책이 바뀐다. 예산을 나눈다. 예산이 는다.';
    const [warning] = repeatWarnings(text);
    expect(warning?.value).toBe(3);
    expect(warning?.message).toContain('"정책"');
  });

  it('연달아 있지 않으면 문단 안에서 흩어져 세 문장에 걸쳐도 경고하지 않는다', () => {
    expect(repeatWarnings('정책은 길다. 예산은 모자란다. 정책을 고친다. 예산을 나눈다. 정책이 바뀐다. 예산이 는다.')).toEqual([]);
    expect(repeatWarnings('정책은 길다. 정책이 바뀐다. 예산은 모자란다. 정책은 남았다.')).toEqual([]);
  });

  it('두 문장에 그치거나 문단이 다르면 경고하지 않는다', () => {
    expect(repeatWarnings('정책은 길다. 정책을 고친다. 예산은 모자란다.')).toEqual([]);
    expect(repeatWarnings('정책은 길다. 정책을 고친다.\n\n정책이 바뀐다.')).toEqual([]);
  });

  it('한 문장 안에서 여러 번 나와도 문장 수로 센다', () => {
    expect(repeatWarnings('정책은 길고 정책은 복잡하다. 정책을 고친다.')).toEqual([]);
  });

  it('사람이 쓴 산문 표본에는 같은 말 되풀이 경고가 없다', () => {
    expect(HUMAN_PROSE.flatMap((text) => repeatWarnings(text))).toEqual([]);
  });

  it('접속사·부사만 겹치면 되풀이로 세지 않는다', () => {
    expect(repeatWarnings('그러나 첫 조사는 짧았다. 그러나 두 번째 답은 길었다. 그러나 세 번째 결론은 달랐다.')).toEqual([]);
    expect(repeatWarnings('하지만 값은 올랐다. 하지만 사람은 줄었다. 하지만 결과는 같았다.')).toEqual([]);
  });

  it('접속사가 섞여 있어도 같은 명사가 되풀이되면 그 명사를 짚는다', () => {
    const text = '그러나 시장은 좁다. 그러나 시장을 넓힌다. 그러나 시장이 바뀐다.';
    const [warning] = repeatWarnings(text);
    expect(warning?.value).toBe(3);
    expect(warning?.message).toContain('"시장"');
  });
});
