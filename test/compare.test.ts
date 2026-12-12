import { describe, expect, it } from 'vitest';
import { changeRate, compare, editDistance, meaningChanges, newRestoreTells } from '../src/compare/compare';

describe('전후 비교', () => {
  it('줄어든 항목과 점수 변화를 보여 주고, 의미 변경이 없으면 개선으로 친다', () => {
    const c = compare('결론적으로 이 방법이 2배 낫다.', '이 방법이 2배 낫다.');
    expect(c.reduced.map((d) => d.ruleId)).toContain('D-1');
    expect(c.scoreDelta).toBeLessThan(0);
    expect(c.improved).toBe(true);
  });

  it('숫자가 바뀌면 의미 변경 의심이고 개선으로 치지 않는다', () => {
    const c = compare('결론적으로 매출이 30% 늘었다.', '매출이 40% 늘었다.');
    expect(c.meaningChanges).toEqual([{ kind: '숫자', original: '30' }]);
    expect(c.scoreDelta).toBeLessThan(0);
    expect(c.improved).toBe(false);
  });

  it('따옴표 안 문장이 바뀌거나 사라지면 의미 변경 의심이다', () => {
    expect(meaningChanges('그는 "내일 간다"고 했다.', '그는 "모레 간다"고 했다.')).toEqual([{ kind: '인용', original: '내일 간다' }]);
    expect(meaningChanges('그는 “내일 간다”고 했다.', '그는 간다고 했다.')).toHaveLength(1);
    expect(meaningChanges('그는 "내일 간다"고 했다.', '그가 "내일 간다"고 말했다.')).toEqual([]);
  });

  it('변경률은 글자 단위 편집 거리 비율이고 30% 초과 경고, 50% 초과 과윤문', () => {
    expect(editDistance('가나다', '가다')).toBe(1);
    expect(changeRate('가나다라마바사아자차', '가나다라마바사아자차')).toBe(0);
    expect(compare('가나다라마바사아자차', '가나다라마바사아XY').changeLevel).toBe('정상');
    expect(compare('가나다라마바사아자차', '가나다라마바XYZW').changeLevel).toBe('경고');
    expect(compare('가나다라마바사아자차', '가나다라마XYZWV').changeLevel).toBe('경고');
    expect(compare('가나다라마바사아자차', '가나다라XYZWVU').changeLevel).toBe('과윤문');
  });

  it('원문에 없던 restore 표현이 생기면 새로 생긴 AI 티로 표시한다', () => {
    const before = '이 교육은 직원이 잠재력을 발휘하도록 돕는다.';
    const after = '이 교육은 직원의 잠재력을 잠금 해제한다.';
    expect(newRestoreTells(before, after).map((t) => t.ruleId)).toContain('AST-01');
    expect(compare(before, after).newRestoreTells.length).toBeGreaterThan(0);
    expect(newRestoreTells(after, after)).toEqual([]);
  });
});
