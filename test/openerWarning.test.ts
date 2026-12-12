import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { AI_PROSE, HUMAN_PROSE } from './qualityCorpus';

const openerWarnings = (text: string) => analyze(text).warnings.filter((warning) => warning.id === 'M-OPENER');

describe('접속사로 시작하는 문장 경고', () => {
  it('절반이 넘는 문장이 접속사로 시작하면 비율과 처방을 경고한다', () => {
    const text =
      '인공지능 기술은 우리 사회에 매우 중요한 영향을 미치고 있다. 이를 통해 우리는 더 효율적인 업무 환경을 구축할 수 있다. 또한, AI는 다양한 분야에서 혁신을 이끌어내고 있다. 결론적으로 AI 기술에 대한 관심이 필요하다.';
    const [warning] = openerWarnings(text);
    expect(warning?.value).toBe(0.75);
    expect(warning?.name).toBe('접속사로 시작하는 문장');
    expect(warning?.message).toContain('4개 중 3개');
    expect(warning?.message).toContain('앞 문장과 이어 붙이거나');
  });

  it('절반 이하이거나 문장이 하나면 경고하지 않는다', () => {
    expect(openerWarnings('그는 왔다. 또한 그는 갔다. 그는 잤다. 그는 먹었다.')).toEqual([]);
    expect(openerWarnings('또한 좋다.')).toEqual([]);
  });

  it('사람이 쓴 산문 표본에는 접속사 시작 경고가 없다', () => {
    expect(HUMAN_PROSE.flatMap((text) => openerWarnings(text))).toEqual([]);
  });

  it('AI 표본 세 편에서 접속사 시작 경고를 찾는다', () => {
    expect(AI_PROSE.filter((text) => openerWarnings(text).length > 0)).toHaveLength(3);
  });
});
