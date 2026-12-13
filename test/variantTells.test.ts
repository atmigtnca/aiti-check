import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_PROSE, HUMAN_BLOG_PROSE, HUMAN_MAIL_PROSE, HUMAN_PARAGRAPH_PROSE, HUMAN_REPORTED_PROSE } from './qualityCorpus';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';
import { POLITE_HUMAN_PROSE } from './politeCorpus';
import { LATEST_HUMAN_PROSE } from './latestAiProse';
import { ASPIRATION_HUMAN_PROSE } from './aspirationCorpus';
import { HUMAN_OUTLOOK_PROSE } from './outlookCorpus';

const spansOf = (text: string, ruleId: string): string[] =>
  analyze(text)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => text.slice(span.start, span.end));

const idsOf = (text: string, ruleId: string, genre: '일반' | '보고서' = '일반'): boolean =>
  analyze(text, genre).spans.some((span) => span.ruleId === ruleId);

describe('상투 주장·구호의 변형 표현을 기존 규칙으로 짚는다', () => {
  it('"도움을 줄 수 있습니다"를 E-1로 짚는다', () => {
    expect(idsOf('이 서비스는 사용자에게 많은 도움을 줄 수 있습니다.', 'E-1')).toBe(true);
    expect(idsOf('이 도구는 앞으로도 도움을 줄 것입니다.', 'E-1')).toBe(true);
    expect(idsOf('형이 동생을 도와 줄 수 있습니다.', 'E-1')).toBe(false);
  });

  it('"노력이 요구됩니다"를 E-3으로 짚는다', () => {
    expect(idsOf('지속적인 노력이 요구됩니다.', 'E-3', '보고서')).toBe(true);
    expect(idsOf('지속적인 노력이 요구된다.', 'E-3', '보고서')).toBe(true);
    expect(idsOf('그는 밤낮없이 노력해 마침내 합격했다.', 'E-3')).toBe(false);
  });

  it('"핵심적인 역할"과 "필수 요소입니다"를 E-7로 짚는다', () => {
    expect(idsOf('이 기술은 핵심적인 역할을 합니다.', 'E-7')).toBe(true);
    expect(idsOf('이 기술은 중요한 역할을 맡고 있습니다.', 'E-7')).toBe(true);
    expect(idsOf('데이터는 현대 사회의 필수 요소입니다.', 'E-7')).toBe(true);
    expect(idsOf('그의 역할은 기록을 남기는 것입니다.', 'E-7')).toBe(false);
    expect(idsOf('중요한 결정을 내렸다.', 'E-7')).toBe(false);
  });

  it('"~의 열쇠·비결입니다" 정의 단정을 E-7로 짚고 문자 열쇠는 뺀다', () => {
    expect(idsOf('혁신은 미래를 여는 열쇠입니다.', 'E-7')).toBe(true);
    expect(idsOf('꾸준함이 성공의 비결입니다.', 'E-7')).toBe(true);
    expect(idsOf('협력은 시너지를 창출하는 중요한 열쇠입니다.', 'E-7')).toBe(true);
    expect(idsOf('이 자물쇠는 열쇠입니다.', 'E-7')).toBe(false);
    expect(spansOf('그는 문을 여는 열쇠를 잃어버렸다. 집에 들어가지 못했다.', 'E-7')).toEqual([]);
  });

  it('"시사하는 바가 큽니다"와 "의미를 지닙니다"를 E-8로 짚는다', () => {
    expect(idsOf('이번 연구는 시사하는 바가 큽니다.', 'E-8')).toBe(true);
    expect(idsOf('이 변화는 우리 삶에 큰 의미를 지닙니다.', 'E-8')).toBe(true);
    expect(idsOf('이 변화는 큰 의미를 지닌다.', 'E-8')).toBe(true);
  });

  it('"활성화하는 데 기여하고 있습니다"와 "성장이 기대됩니다"를 A-26으로 짚는다', () => {
    expect(idsOf('이번 투자는 지역 경제를 활성화하는 데 기여하고 있습니다. 이 투자는 지역 경제를 활성화하는 데 기여하고 있습니다.', 'A-26')).toBe(true);
    expect(idsOf('지속적인 성장이 기대됩니다. 앞으로도 지속적인 성장이 기대됩니다.', 'A-26')).toBe(true);
    expect(spansOf('기상청은 내일 새벽부터 비가 올 것으로 전망했다. 강수량은 20밀리미터 안팎으로 예상된다.', 'A-26')).toEqual([]);
    expect(spansOf('참여자 수는 전년 대비 25% 늘었습니다. 다음 달에 온라인 채널을 넓힙니다.', 'A-26')).toEqual([]);
  });

  it('"다 함께 노력"과 "함께 힘을 모아 노력"을 A-34로 짚는다', () => {
    expect(idsOf('다 함께 노력해 나가야 합니다.', 'A-34')).toBe(true);
    expect(idsOf('함께 힘을 모아 노력해야 합니다.', 'A-34')).toBe(true);
    expect(idsOf('친구들과 함께 점심을 먹었다.', 'A-34')).toBe(false);
  });

  it('"토대가 될 것입니다"와 "밑거름이 됩니다"를 A-35로 짚는다', () => {
    expect(idsOf('이 경험은 토대가 될 것입니다.', 'A-35')).toBe(true);
    expect(spansOf('이 사업은 후속 사업의 밑거름이 됩니다.', 'A-35')).toContain('밑거름이 됩니다');
    expect(idsOf('이 상자는 책을 올려놓는 발판이 되었다.', 'A-35')).toBe(false);
  });

  it('"변화의 출발점입니다"와 "새로운 시작입니다"를 A-37로 짚는다', () => {
    expect(idsOf('변화의 출발점입니다.', 'A-37')).toBe(true);
    expect(idsOf('새로운 시작입니다.', 'A-37')).toBe(true);
    expect(idsOf('그는 새로운 시작을 위해 이사를 갔다.', 'A-37')).toBe(false);
  });

  it('사람 글 열 집합에서 새로 넓힌 규칙이 오탐을 내지 않는다', () => {
    const targets = ['E-1', 'E-3', 'E-7', 'E-8', 'A-26', 'A-34', 'A-35', 'A-37'];
    const before = new Map<string, number>();
    const human = [
      ...HUMAN_PROSE,
      ...HUMAN_BLOG_PROSE,
      ...HUMAN_MAIL_PROSE,
      ...HUMAN_PARAGRAPH_PROSE,
      ...HUMAN_REPORTED_PROSE,
      ...REALISTIC_HUMAN_PROSE,
      ...POLITE_HUMAN_PROSE,
      ...LATEST_HUMAN_PROSE,
      ...ASPIRATION_HUMAN_PROSE,
      ...HUMAN_OUTLOOK_PROSE,
    ];
    for (const text of human) {
      for (const span of analyze(text).spans) {
        if (targets.includes(span.ruleId)) before.set(span.ruleId, (before.get(span.ruleId) ?? 0) + 1);
      }
    }
    expect(Object.fromEntries(before)).toEqual({});
  });
});
