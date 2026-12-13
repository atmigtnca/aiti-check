import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const warningOf = (text: string, id: string) => analyze(text).warnings.find((warning) => warning.id === id);

describe('지표 경고의 걸린 문장 안내', () => {
  it('같은 종결어미 연속은 어미와 가장 긴 구간을 짚는다', () => {
    const text = '그는 먼저 도착했다. 그녀는 늦게 도착했다. 그는 갑니다. 그녀는 봅니다. 그는 잡니다. 그녀는 먹습니다. 마지막은 달랐다.';
    const warning = warningOf(text, 'M-SAME-ENDING');
    expect(warning?.value).toBe(4);
    expect(warning?.sentenceRange).toEqual({ first: 3, last: 6 });
    expect(warning?.message).toContain('같은 종결어미("니다")가 4문장 연속됩니다. 걸린 문장: 3~6번째.');
  });

  it('같은 종결어미 구간이 둘이면 앞 구간을 짚는다', () => {
    const text = '그는 갑니다. 그녀는 봅니다. 그는 잡니다. 그녀는 먹습니다. 그는 왔다. 그녀는 갑니다. 그는 봅니다. 그녀는 잡니다. 그는 먹습니다.';
    const warning = warningOf(text, 'M-SAME-ENDING');
    expect(warning?.sentenceRange).toEqual({ first: 1, last: 4 });
    expect(warning?.message).toContain('걸린 문장: 1~4번째.');
  });

  it('코드 블록 뒤의 문장도 보이는 문장만으로 번호를 매긴다', () => {
    const text = '```\nconst ready = true;\n```\n\n그는 갑니다. 그녀는 봅니다. 그는 잡니다. 그녀는 먹습니다.';
    const warning = warningOf(text, 'M-SAME-ENDING');
    expect(warning?.sentenceRange).toEqual({ first: 1, last: 4 });
  });

  it('접속사로 시작하는 문장의 번호를 짚는다', () => {
    const text = '인공지능 기술은 우리 사회에 매우 중요한 영향을 미치고 있다. 이를 통해 우리는 더 효율적인 업무 환경을 구축할 수 있다. 또한, AI는 다양한 분야에서 혁신을 이끌어내고 있다. 결론적으로 AI 기술에 대한 관심이 필요하다.';
    const warning = warningOf(text, 'M-OPENER');
    expect(warning?.sentenceRange).toEqual({ first: 2, last: 4 });
    expect(warning?.message).toContain('걸린 문장: 2~4번째.');
  });

  it('같은 말 되풀이는 앞 문단을 지나친 뒤의 번호를 짚는다', () => {
    const text = '첫 문단은 짧다. 둘째 문장도 짧다.\n\n현대 사회에서 스트레스는 피할 수 없는 문제이다. 많은 사람들이 다양한 방법으로 스트레스를 해소하고 있다. 운동은 스트레스를 줄이는 데 매우 효과적이다.';
    const warning = warningOf(text, 'M-REPEAT-WORD');
    expect(warning?.sentenceRange).toEqual({ first: 3, last: 5 });
    expect(warning?.message).toContain('걸린 문장: 3~5번째.');
  });

  it('당위 문단의 마지막 문장 번호를 짚는다', () => {
    const text = '계획을 세워야 한다.\n\n중간 문장이다. 마무리는 못 박아야 한다.\n\n끝 문단은 자유롭다.';
    const warning = warningOf(text, 'M-DUTY-ENDING');
    expect(warning?.value).toBe(2);
    expect(warning?.sentenceRange).toEqual({ first: 1, last: 3 });
    expect(warning?.message).toContain('걸린 문장: 1, 3번째.');
  });

  it('한 문장뿐인 문단의 그 문장 번호를 짚는다', () => {
    const text = '첫 문장이다. 이어지는 문장이다.\n\n둘째 문단이다.\n\n셋째 문단이다.\n\n넷째도 한 문장이다.';
    const warning = warningOf(text, 'M-SHORT-PARAGRAPHS');
    expect(warning?.value).toBe(3);
    expect(warning?.sentenceRange).toEqual({ first: 3, last: 5 });
    expect(warning?.message).toContain('걸린 문장: 3~5번째.');
  });
});
