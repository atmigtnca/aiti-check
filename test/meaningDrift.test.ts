import { describe, expect, it } from 'vitest';
import { detectMeaningLoss } from '../src/compare/compare';
import { compare } from '../src/compare/engineCompare';
import { ANTONYM_AHEAD_FLIPS, ANTONYM_AHEAD_KEPT, ANTONYM_FARTHER_SHIFTED, ANTONYM_FAR_SHIFTED, ANTONYM_FLIPS, ANTONYM_KEPT, ANTONYM_LONG_FLIPS, ANTONYM_LONG_KEPT, ANTONYM_MANY_FLIPS, ANTONYM_MANY_KEPT, ANTONYM_SHADOWED, ANTONYM_SHIFTED, ANTONYM_SHORT_FLIPS, ANTONYM_SHORT_KEPT, ANTONYM_SIZE_FLIPS, ANTONYM_SIZE_KEPT, ANTONYM_STRONG_FLIPS, ANTONYM_STRONG_KEPT, ANTONYM_DEEP_FLIPS, ANTONYM_DEEP_KEPT, ANTONYM_LIGHT_FLIPS, ANTONYM_LIGHT_KEPT, ANTONYM_NEAR_FLIPS, ANTONYM_NEAR_KEPT, ANTONYM_WIDE_FLIPS, ANTONYM_WIDE_KEPT, ANTONYM_HOT_FLIPS, ANTONYM_HOT_KEPT, ANTONYM_BRIGHT_FLIPS, ANTONYM_BRIGHT_KEPT, ANTONYM_EASY_FLIPS, ANTONYM_EASY_KEPT, FARTHER_SHIFTED_KEPT, FAR_SHIFTED_KEPT, KOREAN_NUMBER_FLIPS, KOREAN_NUMBER_KEPT, MEANING_KEPT, MULTI_POLARITY_FLIPS, MULTI_POLARITY_KEPT, NEGATION_RUDE_FLIPS, NEGATION_RUDE_KEPT, NEGATION_WORD_FLIPS, NEGATION_WORD_KEPT, POLARITY_FLIPS, POLARITY_SHIFTED, SHIFTED_KEPT } from './meaningCorpus';

function polarityChanges(pair: { before: string; after: string }) {
  return detectMeaningLoss(pair.before, pair.after).filter((change) => change.kind === '부정');
}

function antonymChanges(pair: { before: string; after: string }) {
  return polarityChanges(pair).filter((change) => !change.original.includes('곳'));
}

describe('의미 변경 의심: 부정 표현', () => {
  it('부정 표현이 사라지면 의미가 뒤집힌 것으로 짚는다', () => {
    expect(detectMeaningLoss('이 정책은 실효가 없다.', '이 정책은 실효가 있다.')).toEqual([
      { kind: '부정', original: '1곳 → 0곳' },
    ]);
    expect(detectMeaningLoss('참석자들은 회의에 동의하지 않았다.', '참석자들은 회의에 동의했다.')).toEqual([
      { kind: '부정', original: '1곳 → 0곳' },
    ]);
  });

  it('부정 표현이 새로 생겨도 의미가 뒤집힌 것으로 짚는다', () => {
    expect(detectMeaningLoss('이 결정은 공정하다.', '이 결정은 공정하지 않다.')).toEqual([
      { kind: '부정', original: '0곳 → 1곳' },
    ]);
    expect(detectMeaningLoss('검사 결과에 오류가 있습니다.', '검사 결과에 오류가 없습니다.')).toEqual([
      { kind: '부정', original: '0곳 → 1곳' },
    ]);
  });

  it('부정이 바뀐 표본 12쌍을 모두 짚고, 뜻이 그대로인 표본 10쌍은 짚지 않는다', () => {
    expect(POLARITY_FLIPS.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(12);
    expect(MEANING_KEPT.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(0);
  });

  it('부정이 바뀌면 점수가 줄어도 개선으로 치지 않는다', () => {
    const c = compare('결론적으로 이 정책은 실효가 없다.', '이 정책은 실효가 있다.');
    expect(c.scoreDelta).toBeLessThan(0);
    expect(c.meaningChanges.map((change) => change.kind)).toEqual(['부정']);
    expect(c.meaningChanges[0].original).toBe('1곳 → 0곳');
    expect(c.improved).toBe(false);
  });

  it('따옴표 안에서만 부정이 바뀌면 인용 변경 하나만 짚는다', () => {
    expect(detectMeaningLoss('그는 "안 간다"고 했다.', '그는 "간다"고 했다.')).toEqual([
      { kind: '인용', original: '안 간다' },
    ]);
  });

  it('내용이 다른 문장에 부정이 새로 생긴 것은 의미 변경으로 짚지 않는다', () => {
    expect(
      detectMeaningLoss(
        '기후 변화는 인류가 직면한 가장 중요한 과제 중 하나이다.',
        '탄소 배출을 줄이는 일은 더 미룰 수 없다.',
      ),
    ).toEqual([]);
    expect(detectMeaningLoss('생산성은 도구에서 나오지 않습니다.', '생산성은 도구보다 습관이 좌우합니다.')).toEqual([]);
  });

  it('안내·안전처럼 부정 표지가 아닌 낱말은 세지 않는다', () => {
    expect(detectMeaningLoss('안내를 확인하고 안전을 점검한다.', '안내를 확인하고 안전을 점검했다.')).toEqual([]);
  });

  it('없애다·못지않게·못생긴 낱말 속 표지는 부정으로 세지 않는다', () => {
    expect(NEGATION_WORD_KEPT.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(0);
    expect(NEGATION_WORD_FLIPS.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(3);
  });

  it('못하게 굴다·못되게 대하다처럼 무례함을 뜻하는 꼴은 부정으로 세지 않는다', () => {
    expect(NEGATION_RUDE_KEPT.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(0);
    expect(detectMeaningLoss('그는 못하게 굴었다.', '그는 무례하게 굴었다.')).toEqual([]);
  });

  it('못하게 했다·못 가게 했다처럼 행동을 막는 못은 그대로 부정으로 센다', () => {
    expect(NEGATION_RUDE_FLIPS.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(5);
    expect(polarityChanges(NEGATION_RUDE_FLIPS[0])).toEqual([{ kind: '부정', original: '1곳 → 2곳' }]);
  });

  it('없어지다·못된 말·못할 짓처럼 뜻이 같은 꼴은 부정으로 오탐하지 않는다', () => {
    expect(detectMeaningLoss('회의 자료가 없어졌다.', '회의 자료가 사라졌다.')).toEqual([]);
    expect(detectMeaningLoss('그는 회의에서 못된 말을 했다.', '그는 회의에서 거친 말을 했다.')).toEqual([]);
    expect(detectMeaningLoss('그는 못된 짓을 저질렀다.', '그는 거친 짓을 저질렀다.')).toEqual([]);
    expect(detectMeaningLoss('그는 못할 짓을 저질렀다.', '그는 나쁜 짓을 저질렀다.')).toEqual([]);
    expect(detectMeaningLoss('그는 못지않게 열심히 준비했다.', '그는 열심히 준비했다.')).toEqual([]);
  });

  it('쓰지 못했다·없애지 않았다처럼 어미가 통째로 바뀐 부정 뒤집힘도 짚는다', () => {
    expect(detectMeaningLoss('그녀는 글을 쓰지 못했다.', '그녀는 글을 썼다.')).toEqual([
      { kind: '부정', original: '1곳 → 0곳' },
    ]);
    expect(detectMeaningLoss('그녀는 글을 쓰지 않았다.', '그녀는 글을 썼다.')).toEqual([
      { kind: '부정', original: '1곳 → 0곳' },
    ]);
    expect(detectMeaningLoss('그는 자료를 없앴다.', '그는 자료를 없애지 않았다.')).toEqual([
      { kind: '부정', original: '0곳 → 1곳' },
    ]);
    expect(detectMeaningLoss('그는 자료를 없애지 않았다.', '그는 자료를 없앴다.')).toEqual([
      { kind: '부정', original: '1곳 → 0곳' },
    ]);
    expect(detectMeaningLoss('그는 기회를 잃지 않았다.', '그는 기회를 잃었다.')).toEqual([
      { kind: '부정', original: '1곳 → 0곳' },
    ]);
  });
});

describe('의미 변경 의심: 반대말', () => {
  it('반대말로 뒤집힌 표본 8쌍을 모두 짚고 방향을 적는다', () => {
    expect(ANTONYM_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(8);
    expect(antonymChanges(ANTONYM_FLIPS[0])).toEqual([{ kind: '부정', original: '늘었다 → 줄었다' }]);
    expect(antonymChanges({ before: '수출 물량은 두 배로 줄었다.', after: '수출 물량은 두 배로 늘었다.' })).toEqual([
      { kind: '부정', original: '줄었다 → 늘었다' },
    ]);
  });

  it('뜻이 그대로인 반대말 표본 6쌍은 짚지 않는다', () => {
    expect(ANTONYM_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('크기가 커졌다/작아졌다·벌어졌다/좁혀졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적는다', () => {
    expect(ANTONYM_SIZE_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_SIZE_FLIPS[0])).toEqual([{ kind: '부정', original: '커졌다 → 작아졌다' }]);
    expect(antonymChanges(ANTONYM_SIZE_FLIPS[5])).toEqual([{ kind: '부정', original: '작아졌다 → 커졌다' }]);
  });

  it('크기 변화가 같은 방향인 표본 5쌍은 짚지 않는다', () => {
    expect(ANTONYM_SIZE_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('앞서다/뒤처지다로 뒤집힌 표본 6쌍을 모두 짚고 조사·관형사 표본은 짚지 않는다', () => {
    expect(ANTONYM_AHEAD_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_AHEAD_FLIPS[0])).toEqual([{ kind: '부정', original: '앞서다 → 뒤처지다' }]);
    expect(ANTONYM_AHEAD_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('많아졌다/적어졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_MANY_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_MANY_FLIPS[0])).toEqual([{ kind: '부정', original: '많아졌다 → 적어졌다' }]);
    expect(ANTONYM_MANY_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('길어졌다/짧아졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_LONG_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_LONG_FLIPS[0])).toEqual([{ kind: '부정', original: '길어졌다 → 짧아졌다' }]);
    expect(ANTONYM_LONG_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('강해졌다/약해졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_STRONG_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_STRONG_FLIPS[0])).toEqual([{ kind: '부정', original: '강해졌다 → 약해졌다' }]);
    expect(ANTONYM_STRONG_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('넓어졌다/좁아졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_WIDE_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_WIDE_FLIPS[0])).toEqual([{ kind: '부정', original: '넓어졌다 → 좁아졌다' }]);
    expect(ANTONYM_WIDE_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('가벼워졌다/무거워졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_LIGHT_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_LIGHT_FLIPS[0])).toEqual([{ kind: '부정', original: '가벼워졌다 → 무거워졌다' }]);
    expect(ANTONYM_LIGHT_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('깊어졌다/얕아졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_DEEP_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_DEEP_FLIPS[0])).toEqual([{ kind: '부정', original: '깊어졌다 → 얕아졌다' }]);
    expect(ANTONYM_DEEP_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('가까워졌다/멀어졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_NEAR_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_NEAR_FLIPS[0])).toEqual([{ kind: '부정', original: '가까워졌다 → 멀어졌다' }]);
    expect(ANTONYM_NEAR_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('반대말이 뒤집히면 점수가 줄어도 개선으로 치지 않고 그 문장을 짝지어 보여 준다', () => {
    const c = compare('결론적으로 판매량은 지난해보다 크게 늘었다.', '판매량은 지난해보다 크게 줄었다.');
    expect(c.scoreDelta).toBeLessThan(0);
    expect(c.meaningChanges).toEqual([
      {
        kind: '부정',
        original: '늘었다 → 줄었다',
        sentence: { index: 1, before: '결론적으로 판매량은 지난해보다 크게 늘었다.', after: '판매량은 지난해보다 크게 줄었다.' },
      },
    ]);
    expect(c.improved).toBe(false);
  });

  it('다른 문장에 반대말이 하나씩 있어도 짚지 않는다', () => {
    expect(detectMeaningLoss('지난해 판매는 12% 늘었다.', '올해 재고는 12% 줄었다.')).toEqual([]);
    expect(detectMeaningLoss('비용은 크게 줄었다. 품질은 좋아졌다.', '비용은 크게 줄었다. 품질은 나빠졌다.')).toEqual([
      { kind: '부정', original: '좋아졌다 → 나빠졌다' },
    ]);
  });

  it('남았다가 사라진 표본을 짚고 같은 방향 표본은 짚지 않는다', () => {
    expect(antonymChanges({ before: '자료가 남았다.', after: '자료가 사라졌다.' })).toEqual([
      { kind: '부정', original: '남았다 → 사라졌다' },
    ]);
    expect(antonymChanges({ before: '불이 켜져 남았다.', after: '불이 꺼져 사라졌다.' })).toEqual([
      { kind: '부정', original: '남았다 → 사라졌다' },
    ]);
    expect(antonymChanges({ before: '회의 자료가 없어졌다.', after: '회의 자료가 사라졌다.' })).toEqual([]);
    expect(detectMeaningLoss('자료는 그대로 남아 있다.', '자료는 그대로 남아 있다.')).toEqual([]);
  });

  it('잃었다가 얻은 표본을 짚고 남았다→잃었다 표기는 그대로 둔다', () => {
    expect(antonymChanges({ before: '그는 기회를 잃었다.', after: '그는 기회를 얻었다.' })).toEqual([
      { kind: '부정', original: '잃었다 → 얻었다' },
    ]);
    expect(antonymChanges({ before: '그는 기회를 얻었다.', after: '그는 기회를 잃었다.' })).toEqual([
      { kind: '부정', original: '얻었다 → 잃었다' },
    ]);
    expect(antonymChanges({ before: '그는 기회를 잃었다.', after: '그는 기회를 잃었다.' })).toEqual([]);
    expect(antonymChanges({ before: '자료가 남았다.', after: '자료가 잃었다.' })).toEqual([
      { kind: '부정', original: '남았다 → 사라졌다' },
    ]);
  });
});

describe('의미 변경 의심: 자리가 밀린 문장', () => {
  it('앞에 문장이 끼어들어 자리가 밀려도 반대말 뒤집힘을 짚는다', () => {
    expect(ANTONYM_SHIFTED.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_SHIFTED[0])).toEqual([{ kind: '부정', original: '늘었다 → 줄었다' }]);
  });

  it('앞에 문장이 끼어들어 자리가 밀려도 부정 뒤집힘을 짚는다', () => {
    expect(POLARITY_SHIFTED.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(6);
  });

  it('그대로 남은 문장이 뒤에 있으면 앞에 끼어든 반대말과 짝짓지 않는다', () => {
    expect(ANTONYM_SHADOWED.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(0);
    expect(compare('매출이 30% 늘었다.', '매출이 30% 줄었다. 매출이 30% 늘었다.').meaningChanges).toEqual([]);
  });

  it('자리가 열 문장 밀려도 반대말 뒤집힘을 짚는다', () => {
    expect(ANTONYM_FAR_SHIFTED.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_FAR_SHIFTED[0])).toEqual([{ kind: '부정', original: '늘었다 → 줄었다' }]);
  });

  it('자리가 스물네 문장 밀려도 반대말 뒤집힘을 짚고 뜻이 같은 표본은 짚지 않는다', () => {
    expect(ANTONYM_FARTHER_SHIFTED.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_FARTHER_SHIFTED[0])).toEqual([{ kind: '부정', original: '늘었다 → 줄었다' }]);
    expect(FARTHER_SHIFTED_KEPT.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(0);
  });

  it('멀리 밀린 자리에서 뜻이 그대로인 표본 6쌍은 짚지 않는다', () => {
    expect(FAR_SHIFTED_KEPT.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(0);
  });

  it('자리가 밀려도 뜻이 그대로인 표본 7쌍은 짚지 않는다', () => {
    expect(SHIFTED_KEPT.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(0);
  });

  it('밀린 자리의 문장을 짝지어 보여 준다', () => {
    const c = compare('판매량은 크게 늘었다.', '보고서가 나왔다. 판매량은 크게 줄었다.');
    expect(c.meaningChanges).toEqual([
      {
        kind: '부정',
        original: '늘었다 → 줄었다',
        sentence: { index: 1, before: '판매량은 크게 늘었다.', after: '판매량은 크게 줄었다.' },
      },
    ]);
    expect(c.improved).toBe(false);
  });
});

describe('의미 변경 문장 짝', () => {
  it('부정이 바뀐 문장을 앞뒤 같은 자리로 짝짓는다', () => {
    const c = compare('이 정책은 실효가 없다. 예산은 그대로다.', '이 정책은 실효가 있다. 예산은 그대로다.');
    expect(c.meaningChanges.find((change) => change.kind === '부정')?.sentence).toEqual({
      index: 1,
      before: '이 정책은 실효가 없다.',
      after: '이 정책은 실효가 있다.',
    });
  });
});

describe('의미 변경 의심: 문장마다 뒤집힌 부정', () => {
  it('부정이 뒤집힌 문장마다 한 건씩 짚는다', () => {
    for (const pair of MULTI_POLARITY_FLIPS) {
      const changes = compare(pair.before, pair.after).meaningChanges.filter((change) => change.kind === '부정');
      expect(changes.length, pair.before).toBe(2);
      expect(new Set(changes.map((change) => change.sentence?.index)).size, pair.before).toBe(2);
    }
  });

  it('문서 전체 부정 수가 같아도 문장별로 뒤집혔으면 짚는다', () => {
    const changes = polarityChanges(MULTI_POLARITY_FLIPS[4]);
    expect(changes.map((change) => change.original)).toEqual(['1곳 → 0곳', '0곳 → 1곳']);
  });

  it('부정이 그대로인 표본은 짚지 않는다', () => {
    expect(MULTI_POLARITY_KEPT.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(0);
  });

  it('짧은 문장에서 시작·끝·성공·합격·승패·열림·승인·늘고 줄음이 뒤집힌 표본 12쌍을 모두 짚는다', () => {
    expect(ANTONYM_SHORT_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(12);
    expect(antonymChanges(ANTONYM_SHORT_FLIPS[0])).toEqual([{ kind: '부정', original: '시작됐다 → 끝났다' }]);
    expect(antonymChanges(ANTONYM_SHORT_FLIPS[4])).toEqual([{ kind: '부정', original: '합격했다 → 탈락했다' }]);
    expect(antonymChanges(ANTONYM_SHORT_FLIPS[10])).toEqual([{ kind: '부정', original: '늘었다 → 줄었다' }]);
  });

  it('짧은 문장에서 뜻이 그대로인 표본 8쌍은 짚지 않는다', () => {
    expect(ANTONYM_SHORT_KEPT.filter((pair) => polarityChanges(pair).length > 0)).toHaveLength(0);
  });

  it('앞에 문장이 끼어든 짧은 문장에서도 반대말 뒤집힘을 짚고 제 문장을 보여 준다', () => {
    expect(antonymChanges({ before: '회의가 시작됐다.', after: '보고서가 나왔다. 회의가 끝났다.' })).toEqual([
      { kind: '부정', original: '시작됐다 → 끝났다' },
    ]);
    expect(antonymChanges({ before: '문이 열렸다.', after: '보고서가 나왔다. 문이 닫혔다.' })).toEqual([
      { kind: '부정', original: '열렸다 → 닫혔다' },
    ]);
    const c = compare('회의가 시작됐다.', '보고서가 나왔다. 회의가 끝났다.');
    expect(c.meaningChanges).toEqual([
      {
        kind: '부정',
        original: '시작됐다 → 끝났다',
        sentence: { index: 1, before: '회의가 시작됐다.', after: '회의가 끝났다.' },
      },
    ]);
    expect(c.improved).toBe(false);
  });

  it('한글로 쓴 수치가 바뀌면 숫자 변경으로 짚는다', () => {
    const numberChanges = (pair: { before: string; after: string }) =>
      detectMeaningLoss(pair.before, pair.after).filter((change) => change.kind === '숫자');
    expect(KOREAN_NUMBER_FLIPS.filter((pair) => numberChanges(pair).length > 0)).toHaveLength(7);
    expect(numberChanges(KOREAN_NUMBER_FLIPS[0])).toEqual([{ kind: '숫자', original: '두' }]);
    expect(numberChanges(KOREAN_NUMBER_FLIPS[2])).toEqual([{ kind: '숫자', original: '백만' }]);
    expect(numberChanges(KOREAN_NUMBER_FLIPS[6])).toEqual([{ kind: '숫자', original: '십' }]);
  });

  it('한글 수치와 아라비아 숫자가 같은 값이면 숫자 변경으로 짚지 않는다', () => {
    const numberChanges = (pair: { before: string; after: string }) =>
      detectMeaningLoss(pair.before, pair.after).filter((change) => change.kind === '숫자');
    expect(KOREAN_NUMBER_KEPT.filter((pair) => numberChanges(pair).length > 0)).toHaveLength(0);
    expect(detectMeaningLoss('생산량은 2배로 늘었다.', '생산량은 두 배로 늘었다.')).toEqual([]);
  });

  it('짚은 문장은 원문과 고친 글의 제 문장을 함께 보여 준다', () => {
    const pair = MULTI_POLARITY_FLIPS[0];
    const changes = compare(pair.before, pair.after).meaningChanges.filter((change) => change.kind === '부정');
    expect(changes.map((change) => change.sentence?.before)).toEqual([
      '이 정책은 실효가 없다.',
      '예산은 아직 확정되지 않았다.',
    ]);
    expect(changes.map((change) => change.sentence?.after)).toEqual([
      '이 정책은 실효가 있다.',
      '예산은 이미 확정되었다.',
    ]);
  });

  it('더워졌다/추워졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_HOT_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_HOT_FLIPS[0])).toEqual([{ kind: '부정', original: '더워졌다 → 추워졌다' }]);
    expect(ANTONYM_HOT_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('밝아졌다/어두워졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_BRIGHT_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_BRIGHT_FLIPS[0])).toEqual([{ kind: '부정', original: '밝아졌다 → 어두워졌다' }]);
    expect(ANTONYM_BRIGHT_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });

  it('쉬워졌다/어려워졌다로 뒤집힌 표본 6쌍을 모두 짚고 방향을 적으며 같은 방향 표본은 짚지 않는다', () => {
    expect(ANTONYM_EASY_FLIPS.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(6);
    expect(antonymChanges(ANTONYM_EASY_FLIPS[0])).toEqual([{ kind: '부정', original: '쉬워졌다 → 어려워졌다' }]);
    expect(ANTONYM_EASY_KEPT.filter((pair) => antonymChanges(pair).length > 0)).toHaveLength(0);
  });
});
