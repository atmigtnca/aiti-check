import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { WEIGHTS } from '../src/engine/score';

const UNIFORM_PARAGRAPHS = [
  '봄바람이 언덕을 넘어 들판 위를 스치며 지나간다. 햇살은 마당 끝의 감나무 가지에 머물러 빛난다. 아이들은 골목 어귀에서 공을 차며 웃음소리를 높인다.',
  '가을비가 처마 끝을 두드리며 밤새 창문을 적신다. 노란 은행잎은 젖은 보도 위에 겹겹이 쌓여 간다. 시장 상인들은 천막을 거두고 막걸리 잔을 나눈다.',
  '겨울바람이 강둑을 휘감아 눈발을 세차게 몰아친다. 얼어붙은 강물 위로 갈대 그림자가 길게 누워 있다. 어부들은 그물에 걸린 빙어를 손바닥에 담는다.',
  '여름 햇살이 논바닥을 달궈 벼 이삭이 고개를 숙인다. 개울가의 버드나무는 늘어진 가지로 그늘을 만든다. 농부들은 모자를 벗어 손등으로 땀을 닦는다.',
].join('\n\n');

const VARIED_PARAGRAPHS = [
  '짧게 적는다.',
  '이 문단은 아주 길게 이어지는 문장으로 이루어져 있다. 두 번째 문장도 마찬가지로 길게 이어지며 정보를 덧붙인다. 세 번째 문장 역시 길게 이어져 전체 분량을 크게 만든다. 네 번째 문장까지 이어지면 이 문단의 길이가 다른 문단과 크게 달라진다. 다섯 번째 문장도 이어져 분량은 더 늘어난다.',
  '마지막 문단이다.',
].join('\n\n');

const paraUniformSpans = (text: string) =>
  analyze(text).spans.filter((span) => span.ruleId === 'M-PARA-UNIFORM');

describe('문단 길이 균일성', () => {
  it('문단이 세 개 이상이고 길이가 고르면 문단 균일성을 짚는다', () => {
    const spans = paraUniformSpans(UNIFORM_PARAGRAPHS);
    expect(spans).toHaveLength(1);
    expect(spans[0].name).toBe('문단 길이 균일성');
    expect(spans[0].weight).toBe(WEIGHTS.S1);
    expect(spans[0].text.length).toBeGreaterThan(0);
    expect(UNIFORM_PARAGRAPHS.includes(spans[0].text)).toBe(true);
  });

  it('문단 길이가 크게 다르면 문단 균일성을 짚지 않는다', () => {
    expect(paraUniformSpans(VARIED_PARAGRAPHS)).toHaveLength(0);
  });

  it('한 문단뿐인 글에서는 문단 균일성을 짚지 않는다', () => {
    expect(paraUniformSpans(UNIFORM_PARAGRAPHS.replace(/\n\n/g, ' '))).toHaveLength(0);
  });

  it('두 문단뿐인 글에서는 문단 균일성을 짚지 않는다', () => {
    const two = UNIFORM_PARAGRAPHS.split('\n\n').slice(0, 2).join('\n\n');
    expect(paraUniformSpans(two)).toHaveLength(0);
  });

  it('점수에 무게가 실려 등급 경계 아래 글의 점수를 올린다', () => {
    const res = analyze(UNIFORM_PARAGRAPHS);
    const span = res.spans.find((s) => s.ruleId === 'M-PARA-UNIFORM');
    expect(span).toBeDefined();
    expect(res.score.grade).not.toBe('낮음');
  });
});
