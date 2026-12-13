import { describe, expect, it } from 'vitest';
import { ruleCatalog, searchRules } from '../src/engine/rules/catalog';

describe('검사 규칙 목록', () => {
  const rules = ruleCatalog('일반');

  it('패턴 70개와 어휘 197개를 패턴부터 담는다', () => {
    expect(rules).toHaveLength(267);
    expect(rules[0]).toMatchObject({ id: 'A-2', kind: '패턴', level: 'S2' });
    expect(rules.filter((rule) => rule.kind === '패턴')).toHaveLength(70);
    expect(rules.find((rule) => rule.id === 'AST-01')).toMatchObject({
      name: '잠재력을 잠금 해제하다',
      kind: '어휘',
      level: '교체 어휘',
    });
  });

  it('규칙 번호는 서로 겹치지 않는다', () => {
    const ids = rules.map((rule) => rule.id);
    expect(ids).toHaveLength(new Set(ids).size);
  });

  it('고른 장르의 처방을 보여 준다', () => {
    expect(ruleCatalog('보고서').find((rule) => rule.id === 'X-14')?.prescription).toContain('세 가지 과제');
    expect(ruleCatalog('논문').find((rule) => rule.id === 'X-14')?.prescription).toContain('세 요소');
    expect(ruleCatalog('메일').find((rule) => rule.id === 'X-14')?.prescription).toContain('실제 구성 요소');
  });

  it('찾는 말과 종류로 거르고 빈 결과를 돌려준다', () => {
    expect(searchRules(rules, 'A-3', '전체').map((rule) => rule.id)).toEqual([
      'A-3',
      'A-30',
      'A-31',
      'A-32',
      'A-33',
      'A-39',
      'A-34',
      'A-35',
      'A-36',
      'A-37',
      'A-38',
    ]);
    expect(searchRules(rules, '잠재력', '어휘').map((rule) => rule.id)).toEqual(['AST-01']);
    expect(searchRules(rules, '  ', '패턴')).toHaveLength(70);
    expect(searchRules(rules, '없는말', '전체')).toHaveLength(0);
    expect(searchRules(rules, 'A-3', '어휘')).toHaveLength(0);
  });
});
