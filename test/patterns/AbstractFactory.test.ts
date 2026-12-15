import { describe, expect, it } from 'vitest';
import { genreKit } from '../../src/engine/genre';
import { GENRES, type Rule } from '../../src/engine/types';

function ruleWithSkip(id: string, skipGenres: Rule['skipGenres']): Rule {
  return {
    id,
    source: 'lexicon',
    name: id,
    prescription: {},
    skipGenres,
    restore: false,
    find: () => [],
  };
}

describe('Abstract Factory 장르 키트', () => {
  it('장르 키트마다 처방 선택기·제외 정책·임계값이 같은 장르로 묶여 나온다', () => {
    const expectations = {
      보고서: { skipped: '보고서', ratio: 0.65, min: 2, id: 'D-2' },
      논문: { skipped: '논문', ratio: 0.65, min: 4, id: 'A-3' },
      일반: { skipped: '일반', ratio: 0.65, min: 3, id: 'E-3' },
      메일: { skipped: '메일', ratio: 0.7, min: 5, id: 'F-5' },
    } as const;
    for (const genre of GENRES) {
      const kit = genreKit(genre);
      const expected = expectations[genre];
      expect(kit.genre).toBe(genre);
      const selector = kit.createPrescriptionSelector();
      expect(selector.pick({ [genre]: `${genre} 처방`, 일반: '일반 처방' })).toBe(`${genre} 처방`);
      const policy = kit.createExclusionPolicy();
      expect(policy.skips(ruleWithSkip('X-1', [expected.skipped]))).toBe(true);
      expect(policy.skips(ruleWithSkip('X-2', []))).toBe(false);
      const thresholds = kit.createThresholds();
      expect(thresholds.commaSentenceRatio).toBe(expected.ratio);
      expect(thresholds.patternMinCount[expected.id]).toBe(expected.min);
    }
  });

  it('장르 키트는 장르마다 다른 제외 규칙과 임계값을 돌려준다', () => {
    expect(genreKit('논문').createExclusionPolicy().skips(ruleWithSkip('A-9', []))).toBe(true);
    expect(genreKit('일반').createExclusionPolicy().skips(ruleWithSkip('A-9', []))).toBe(false);
    expect(genreKit('메일').createThresholds().commaSentenceRatio).not.toBe(genreKit('일반').createThresholds().commaSentenceRatio);
  });
});
