import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { markId } from '../src/ui/markAnchor';

describe('형광펜 위치 이름', () => {
  it('한 글의 모든 걸린 구간에 서로 다른 위치 이름을 준다', () => {
    const result = analyze('이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 또한, 운영에 있어 필요하다.', '일반');
    const ids = result.spans.map(markId);
    expect(ids.length).toBeGreaterThan(3);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^mark-[A-Z]+-\d+:\d+:\d+$/);
  });

  it('같은 구간은 몇 번을 물어도 같은 이름이다', () => {
    const result = analyze('결론적으로 좋다.', '일반');
    const span = result.spans[0];
    expect(markId(span)).toBe(markId({ ...span }));
  });
});
