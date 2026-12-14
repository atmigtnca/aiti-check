import { describe, expect, it } from 'vitest';
import { RULE_WINDOW_SIZE, ruleCatalog, ruleWindow, searchRules } from '../src/engine/rules/catalog';

describe('검사 규칙 목록 창', () => {
  const rules = ruleCatalog('일반');

  it('첫 창은 30개를 보여 주고 남은 수를 센다', () => {
    const window = ruleWindow(rules, RULE_WINDOW_SIZE);
    expect(window.visible).toHaveLength(30);
    expect(window.visible[0].id).toBe('A-2');
    expect(window.remaining).toBe(rules.length - 30);
  });

  it('한도가 목록보다 크면 전부 보여 주고 남기지 않는다', () => {
    expect(ruleWindow(rules, Number.MAX_SAFE_INTEGER)).toMatchObject({ remaining: 0 });
    expect(ruleWindow(rules, Number.MAX_SAFE_INTEGER).visible).toHaveLength(269);
    expect(ruleWindow(rules, 269).remaining).toBe(0);
  });

  it('한도가 정확히 목록 크기면 남기지 않는다', () => {
    expect(ruleWindow(rules, 30)).toMatchObject({ remaining: rules.length - 30 });
    expect(ruleWindow(ruleCatalog('일반').slice(0, 30), 30)).toMatchObject({ remaining: 0 });
  });

  it('음수·0·소수·숫자가 아닌 한도를 안전하게 다룬다', () => {
    expect(ruleWindow(rules, 0)).toMatchObject({ remaining: rules.length });
    expect(ruleWindow(rules, 0).visible).toHaveLength(0);
    expect(ruleWindow(rules, -5).visible).toHaveLength(0);
    expect(ruleWindow(rules, 12.9).visible).toHaveLength(12);
    expect(ruleWindow(rules, Number.NaN).visible).toHaveLength(0);
    expect(ruleWindow(rules, Number.NaN).remaining).toBe(rules.length);
  });

  it('찾은 결과에만 창을 적용한다', () => {
    const found = searchRules(rules, 'A-3', '전체');
    expect(ruleWindow(found, RULE_WINDOW_SIZE)).toMatchObject({ remaining: 0 });
    expect(ruleWindow(found, RULE_WINDOW_SIZE).visible.map((rule) => rule.id)).toEqual([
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
  });
});
