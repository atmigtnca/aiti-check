import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

function hits(text: string, ruleId: string): string[] {
  return analyze(text)
    .spans.filter((span) => span.ruleId === ruleId)
    .map((span) => span.text);
}

describe('사람 글에만 걸리던 어휘 규칙 다듬기', () => {
  it('취약점을 깨닫는 문장은 닫았다는 뜻으로 읽지 않는다', () => {
    expect(hits('그는 취약점을 깨닫는 순간 대응이 늦었음을 알았다.', 'WEB-007')).toEqual([]);
    expect(hits('보안 구멍을 깨닫고 나서야 패치를 검토했다.', 'WEB-007')).toEqual([]);
  });

  it('결함을 닫았다는 문장은 그대로 짚는다', () => {
    expect(hits('이번 패치로 남아 있던 취약점 세 개를 닫았다.', 'WEB-007')).toEqual(['취약점 세 개를 닫았']);
    expect(hits('보안 구멍을 닫았다.', 'WEB-007')).toEqual(['보안 구멍을 닫았']);
  });

  it('일환으로 한 번만 쓴 글은 짚지 않는다', () => {
    expect(hits('이 사업은 지역 경제 활성화를 위한 정책의 일환으로 추진됐다.', 'WEB-066')).toEqual([]);
    expect(hits('새로운 양상을 보인다.', 'WEB-066')).toEqual([]);
  });

  it('일환 표현이 두 번 나오면 짚는다', () => {
    expect(hits('이 조치는 개혁의 일환으로 추진됐으며, 새로운 양상을 보인다.', 'WEB-066')).toEqual([
      '의 일환으로',
      '양상을 보인',
    ]);
  });
});
