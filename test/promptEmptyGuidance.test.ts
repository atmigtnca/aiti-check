import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { rewritePrompt } from '../src/prompt/rewritePrompt';

function occurrences(text: string, needle: string): number {
  return text.split(needle).length - 1;
}

describe('고칠 곳이 없을 때 프롬프트 안내', () => {
  it('지적과 경고가 없는 글은 빈 안내를 한 번만 적고 빈 목록 확인 줄을 넣지 않는다', () => {
    const prompt = rewritePrompt(analyze('오늘은 비가 온다. 바람도 분다.'));
    expect(occurrences(prompt, '표시된 곳이 없습니다')).toBe(1);
    expect(prompt).toContain('- 글을 그대로 돌려주세요.');
    expect(prompt).not.toContain('- 위 목록의 항목을 모두 반영했는가');
    expect(prompt).not.toContain('[문서 전체]의 지시를 반영했는가');
  });

  it('문서 경고만 있는 글은 빈 안내를 한 번만 적고 문서 전체 확인 줄을 한 번만 든다', () => {
    const prompt = rewritePrompt(analyze('그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.'));
    expect(occurrences(prompt, '표시된 곳이 없습니다')).toBe(1);
    expect(prompt).toContain('- 위 [문서 전체] 지시만 반영해 고쳐 주세요.');
    expect(occurrences(prompt, '[문서 전체]의 지시를 반영했는가')).toBe(1);
    expect(prompt).not.toContain('- 위 목록의 항목을 모두 반영했는가');
    expect(prompt).not.toContain('글을 그대로 돌려주세요');
  });

  it('지적이 있는 글은 목록 확인 줄과 문서 전체 확인 줄을 함께 둔다', () => {
    const prompt = rewritePrompt(analyze('이는 현대 사회에서 매우 중요한 역할을 합니다. 또한 다양한 측면에서 긍정적인 영향을 미칠 수 있습니다. 결론적으로 이러한 현상은 우리 삶에 큰 변화를 가져올 것입니다.'));
    expect(prompt).toContain('- 위 목록의 항목을 모두 반영했는가');
    expect(prompt).toContain('- [문서 전체]의 지시를 함께 반영했는가');
  });
});
