import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { AI_OUTLOOK_PROSE, HUMAN_OUTLOOK_PROSE } from './outlookCorpus';

const outlookSpans = (text: string) => analyze(text).spans.filter((span) => span.ruleId === 'D-14');

describe('근거 없는 전망·기대 상투어 검사', () => {
  it('가능성·기대·지평·판도·전환점 전망 문장을 모두 짚는다', () => {
    for (const text of AI_OUTLOOK_PROSE) {
      expect(outlookSpans(text), text).toHaveLength(1);
    }
  });

  it('숫자·지난 일·개인 경험이 붙은 사람 문장은 짚지 않는다', () => {
    for (const text of HUMAN_OUTLOOK_PROSE) {
      expect(outlookSpans(text), text).toEqual([]);
    }
  });

  it('넓힌 다섯 형태를 형태만 바꿔 써도 짚는다', () => {
    const forms: readonly (readonly [string, string])[] = [
      ['가능성을 열어줄', '이 사업은 마을에 새 가능성을 열어줄 것이다.'],
      ['기회를 열어주는', '이 제도는 청년에게 기회를 열어주는 장치다.'],
      ['기대를 모으고', '신제품은 벌써 기대를 모으고 있다.'],
      ['지평을 열었', '이 연구는 새 지평을 열었다.'],
      ['판도를 바꿀', '이 합병은 시장 판도를 바꿀 것이다.'],
      ['전환점이 될', '올해는 팀의 전환점이 될 해다.'],
    ];
    for (const [matched, text] of forms) {
      const spans = analyze(text).spans.filter((span) => span.ruleId === 'D-14');
      expect(spans.map((span) => span.text), text).toEqual([matched]);
    }
  });

  it('같은 낱말이 일상 장면에 쓰이면 짚지 않는다', () => {
    const quiet = [
      '가게 문을 열었더니 손님이 몰렸다.',
      '주말에 시장을 열어 지역 농산물을 팔았다.',
      '그는 새 사업을 열어 돈을 벌었다.',
      '이번 대회는 예선에서 끝났다.',
    ];
    for (const text of quiet) {
      expect(outlookSpans(text), text).toEqual([]);
    }
  });

  it('문장 하나짜리 글에서도 단발로 짚는다', () => {
    expect(outlookSpans('이 정책은 지역 경제의 판도를 바꿀 것으로 보인다.')).toHaveLength(1);
  });

  it('전망 문장이 여러 문장인 글에서도 같은 규칙으로 한 번만 센다', () => {
    const text = '이 기술은 판도를 바꿀 것이다. 또한 새로운 가능성을 열어줄 것이다.';
    expect(outlookSpans(text)).toHaveLength(2);
  });
});
