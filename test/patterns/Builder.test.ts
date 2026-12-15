import { describe, expect, it } from 'vitest';
import { MissingStepError, PromptBuilder } from '../../src/prompt/promptBuilder';

describe('Builder 프롬프트 조립', () => {
  it('필수 단계가 빠지면 build()가 빠진 단계를 담은 오류를 던진다', () => {
    const builder = new PromptBuilder();
    let caught: unknown;
    try {
      builder.build();
    } catch (error) {
      caught = error;
    }
    if (!(caught instanceof MissingStepError)) throw caught;
    expect(caught.missing).toEqual(['대상', '강도', '장르', '보존 규칙', '고칠 곳', '원문']);
  });

  it('단계를 순서대로 불러 build()하면 완성된 프롬프트를 돌려준다', () => {
    const builder = new PromptBuilder();
    expect(builder.forTarget('Claude')).toBe(builder);
    expect(builder.withIntensity('보통')).toBe(builder);
    expect(builder.inGenre('일반')).toBe(builder);
    expect(builder.preserving(['사실은 그대로 둔다.'])).toBe(builder);
    expect(builder.withItems([])).toBe(builder);
    expect(builder.withOriginal('원문이다.')).toBe(builder);
    const prompt = builder.build();
    expect(prompt).toEqual({
      target: 'Claude',
      intensity: '보통',
      genre: '일반',
      preserveRules: ['사실은 그대로 둔다.'],
      warnings: [],
      items: [],
      ignoredCount: 0,
      original: '원문이다.',
    });
  });

  it('원문이 공백뿐이면 build()가 원문 누락으로 막는다', () => {
    expect(() =>
      new PromptBuilder()
        .forTarget('ChatGPT')
        .withIntensity('보통')
        .inGenre('일반')
        .preserving([])
        .withItems([])
        .withOriginal('   ')
        .build(),
    ).toThrow(MissingStepError);
  });
});
