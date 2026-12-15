import { describe, expect, it } from 'vitest';
import type { AnalysisNode } from '../../src/engine/document';
import { analyze } from '../../src/engine/pipeline';

function childCount(node: AnalysisNode): number {
  const children = node.children();
  return children.length === 0 ? node.count() : children.reduce((sum, child) => sum + childCount(child), 0);
}

function childWeight(node: AnalysisNode): number {
  const children = node.children();
  return children.length === 0 ? node.weight() : children.reduce((sum, child) => sum + childWeight(child), 0);
}

describe('Composite 노드 합산', () => {
  it('문서·문단·문장 노드의 합계가 자식 합과 같다', () => {
    const result = analyze('좋은 날이다. 결론적으로 이 방법이 낫다.\n\nAI에 의해 생성됐고 도구에 의해 만든 결과도 늘었다.');
    expect(result.doc.count()).toBe(result.doc.children().reduce((sum, node) => sum + node.count(), 0));
    expect(result.doc.weight()).toBe(result.doc.children().reduce((sum, node) => sum + node.weight(), 0));
    expect(result.doc.count()).toBe(childCount(result.doc));
    expect(result.doc.weight()).toBe(childWeight(result.doc));
    for (const paragraph of result.doc.paragraphs) {
      expect(paragraph.count()).toBe(paragraph.sentences.reduce((sum, sentence) => sum + sentence.count(), 0));
      expect(paragraph.weight()).toBe(paragraph.sentences.reduce((sum, sentence) => sum + sentence.weight(), 0));
    }
  });

  it('문장 노드는 자기 스팬만 세고 자식이 없다', () => {
    const result = analyze('결론적으로 이 방법이 낫다.');
    const sentence = result.doc.sentences()[0];
    expect(sentence.children()).toEqual([]);
    expect(sentence.count()).toBe(sentence.spans().length);
    expect(sentence.weight()).toBe(sentence.spans().reduce((sum, span) => sum + span.weight, 0));
  });
});
