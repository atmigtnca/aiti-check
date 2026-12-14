import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { customRules } from '../src/engine/rules/customRule';
import { hitDigest } from '../src/prompt/hitDigest';

const newlineRules = customRules([
  {
    id: 'nl1',
    name: '내 규칙\n- 가짜 항목',
    pattern: '잠재력[\\s\\S]{0,3}잠금',
    prescription: '고치는 법입니다\r\n- 가짜 처방 줄',
    genre: '전체',
  },
]);

describe('걸린 항목 복사문의 줄 접기', () => {
  it('커스텀 규칙 이름과 처방의 줄바꿈을 공백으로 접어 가짜 항목 줄을 만들지 않는다', () => {
    const result = analyze('이 교육은 직원의 잠재력을\n잠금 해제한다.', '일반', undefined, newlineRules);
    const digest = hitDigest(result);
    const lines = digest.split('\n');
    expect(lines.some((line) => line.startsWith('- 가짜'))).toBe(false);
    expect(digest).toContain('U-nl1 내 규칙 - 가짜 항목 "잠재력을 잠금"');
    expect(digest).toContain('처방: 고치는 법입니다 - 가짜 처방 줄');
    expect(lines.filter((line) => line.startsWith('  - '))).toHaveLength(2);
  });

  it('문서 경고 이름과 메시지의 줄바꿈도 한 줄로 접는다', () => {
    const result = analyze('오늘은 비가 온다. 바람도 분다.', '일반');
    (result.warnings as unknown[]).push({ id: 'X-1', name: '경고명\n- 가짜 경고', message: '메시지\n둘째 줄입니다' });
    const digest = hitDigest(result);
    expect(digest.split('\n').some((line) => line.startsWith('- 가짜'))).toBe(false);
    expect(digest).toContain('- 경고명 - 가짜 경고: 메시지 둘째 줄입니다');
  });

  it('긴 복사문을 규칙별로 묶어도 처방 줄바꿈을 접어 한 줄로 둔다', () => {
    const text = Array.from({ length: 300 }, (_, index) => `${index + 1}번째 문장이다. 결론적으로 잠재력을 잠금 해제한다.`).join(' ');
    const result = analyze(text, '일반', undefined, newlineRules);
    const digest = hitDigest(result);
    expect(digest.split('\n').some((line) => line.startsWith('- 가짜'))).toBe(false);
    expect(digest).toContain('고치는 법입니다 - 가짜 처방 줄');
    expect(digest).toContain('항목을 규칙 3가지로 묶었습니다');
  });
});
