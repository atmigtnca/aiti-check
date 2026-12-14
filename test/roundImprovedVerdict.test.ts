import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare/engineCompare';
import { compareDigest } from '../src/compare/compareDigest';
import { roundDraftOf } from '../src/history/rounds';

const dutyBefore = '자료를 제출해야 합니다. 검토를 마쳐야 합니다. 확인을 받아야 합니다. 보고를 드려야 합니다.';
const variedAfter = '자료를 냈고요. 검토는 마쳤어요. 확인을 받았다. 보고를 드렸지요.';

describe('회차 개선 판정', () => {
  it('점수는 그대로이고 문서 경고만 줄면 복사문과 같이 개선으로 본다', () => {
    const comparison = compare(dutyBefore, variedAfter, '일반');
    expect(comparison.scoreDelta).toBe(0);
    expect(comparison.after.warnings.length).toBeLessThan(comparison.before.warnings.length);
    expect(compareDigest(comparison)).toContain('판정: 개선');
    expect(roundDraftOf(comparison, variedAfter).improved).toBe(true);
  });

  it('같은 종결어미 경고만 줄어도 개선으로 본다', () => {
    const before = '그는 자료를 검토했다. 그녀는 보고서를 작성했다. 아이는 점심을 제출했다. 아버지는 내용을 확인했다.';
    const after = '그는 자료를 검토했고 그녀는 보고서를 작성했으며 아이는 점심을 냈고 아버지는 내용을 확인했다.';
    const comparison = compare(before, after, '일반');
    expect(comparison.scoreDelta).toBe(0);
    expect(comparison.after.warnings.length).toBeLessThan(comparison.before.warnings.length);
    expect(roundDraftOf(comparison, after).improved).toBe(true);
  });

  it('경고가 그대로인 채 점수도 그대로면 개선으로 보지 않는다', () => {
    const comparison = compare(dutyBefore, dutyBefore, '일반');
    expect(roundDraftOf(comparison, dutyBefore).improved).toBe(false);
  });

  it('경고가 늘어 점수가 그대로면 개선으로 보지 않는다', () => {
    const comparison = compare(variedAfter, dutyBefore, '일반');
    expect(comparison.scoreDelta).toBe(0);
    expect(comparison.after.warnings.length).toBeGreaterThan(comparison.before.warnings.length);
    expect(roundDraftOf(comparison, dutyBefore).improved).toBe(false);
  });

  it('점수가 줄면 경고가 그대로여도 개선으로 본다', () => {
    const before = '이 문제에 있어 중요하다. 설계에 있어서 핵심이다.';
    const after = '이 문제에서 중요하다. 설계에서 핵심이다.';
    const comparison = compare(before, after, '일반');
    expect(comparison.scoreDelta).toBeLessThan(0);
    expect(roundDraftOf(comparison, after).improved).toBe(true);
  });
});
