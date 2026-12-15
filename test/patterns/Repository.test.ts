import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CheckDraft, CheckEdit, CheckRecord, CheckSummary } from '../../src/history/checkModel';
import type { CheckRepository } from '../../src/history/checkRepository';
import type { ComparisonRound, RoundDraft } from '../../src/history/rounds';
import { CheckRepositoryContext, useCheckRepository } from '../../src/history/useChecks';

class MemoryCheckRepository implements CheckRepository {
  private readonly checks = new Map<string, CheckRecord>();
  private readonly rounds = new Map<string, ComparisonRound[]>();
  private sequence = 0;

  async create(uid: string, draft: CheckDraft): Promise<CheckRecord> {
    this.sequence += 1;
    const id = `c${this.sequence}`;
    const record: CheckRecord = {
      id,
      title: draft.title?.trim() || '제목',
      memo: draft.memo ?? '',
      genre: draft.genre,
      text: draft.text,
      score: draft.score,
      grade: draft.grade,
      hitCount: draft.hitCount,
      topHits: draft.topHits.map((hit) => ({ ...hit })),
      archived: false,
      createdAt: this.sequence,
      updatedAt: this.sequence,
    };
    this.checks.set(`${uid}/${id}`, record);
    return record;
  }

  async list(uid: string): Promise<CheckSummary[]> {
    return [...this.checks.entries()]
      .filter(([key]) => key.startsWith(`${uid}/`))
      .map(([, record]) => ({
        id: record.id,
        title: record.title,
        memo: record.memo,
        genre: record.genre,
        score: record.score,
        grade: record.grade,
        hitCount: record.hitCount,
        topHits: record.topHits,
        archived: record.archived,
        createdAt: record.createdAt,
      }));
  }

  async get(uid: string, id: string): Promise<CheckRecord | null> {
    return this.checks.get(`${uid}/${id}`) ?? null;
  }

  async update(uid: string, id: string, edit: CheckEdit): Promise<CheckRecord> {
    const current = this.checks.get(`${uid}/${id}`);
    if (!current) throw new Error('기록 없음');
    const next = { ...current, title: edit.title, memo: edit.memo, updatedAt: current.updatedAt + 1 };
    this.checks.set(`${uid}/${id}`, next);
    return next;
  }

  async archive(uid: string, id: string): Promise<CheckRecord> {
    const current = this.checks.get(`${uid}/${id}`);
    if (!current) throw new Error('기록 없음');
    const next = { ...current, archived: true, updatedAt: current.updatedAt + 1 };
    this.checks.set(`${uid}/${id}`, next);
    return next;
  }

  async remove(uid: string, id: string): Promise<void> {
    this.checks.delete(`${uid}/${id}`);
    this.rounds.delete(`${uid}/${id}`);
  }

  async saveRound(uid: string, checkId: string, draft: RoundDraft): Promise<ComparisonRound> {
    const key = `${uid}/${checkId}`;
    const list = this.rounds.get(key) ?? [];
    const round: ComparisonRound = { id: `r${list.length + 1}`, ...draft, createdAt: list.length + 1 };
    this.rounds.set(key, [...list, round]);
    return round;
  }

  async listRounds(uid: string, checkId: string): Promise<ComparisonRound[]> {
    return [...(this.rounds.get(`${uid}/${checkId}`) ?? [])];
  }

  async removeRound(uid: string, checkId: string, roundId: string): Promise<void> {
    const key = `${uid}/${checkId}`;
    this.rounds.set(
      key,
      (this.rounds.get(key) ?? []).filter((round) => round.id !== roundId),
    );
  }

  async removeAll(uid: string): Promise<void> {
    for (const key of [...this.checks.keys()]) {
      if (key.startsWith(`${uid}/`)) {
        this.checks.delete(key);
        this.rounds.delete(key);
      }
    }
  }
}

describe('Repository 계약 사용', () => {
  it('같은 CheckRepository 계약을 메모리 구현으로 그대로 쓴다', async () => {
    const repository: CheckRepository = new MemoryCheckRepository();
    const created = await repository.create('u1', {
      genre: '일반',
      text: '본문이다.',
      score: 1.2,
      grade: '낮음',
      hitCount: 0,
      topHits: [],
    });
    expect((await repository.get('u1', created.id))?.text).toBe('본문이다.');
    expect((await repository.list('u1')).map((record) => record.id)).toEqual([created.id]);

    const updated = await repository.update('u1', created.id, { title: '새 제목', memo: '메모' });
    expect(updated.title).toBe('새 제목');
    expect(updated.memo).toBe('메모');
    expect((await repository.archive('u1', created.id)).archived).toBe(true);

    const round = await repository.saveRound('u1', created.id, {
      text: '고친 글이다.',
      beforeScore: 1,
      afterScore: 0.5,
      scoreDelta: -0.5,
      changeRate: 0.1,
      changeRateEstimated: false,
      changeLevel: '정상',
      improved: true,
    });
    expect((await repository.listRounds('u1', created.id)).map((item) => item.id)).toEqual([round.id]);
    await repository.removeRound('u1', created.id, round.id);
    expect(await repository.listRounds('u1', created.id)).toEqual([]);

    await repository.remove('u1', created.id);
    expect(await repository.get('u1', created.id)).toBeNull();
    const second = await repository.create('u1', {
      genre: '일반',
      text: '둘째다.',
      score: 0,
      grade: '낮음',
      hitCount: 0,
      topHits: [],
    });
    await repository.removeAll('u1');
    expect(await repository.get('u1', second.id)).toBeNull();
  });

  it('화면 훅은 제공한 저장소를 그대로 돌려준다', () => {
    const repository = new MemoryCheckRepository();
    function Probe() {
      const used = useCheckRepository();
      return createElement('span', null, used === repository ? '같음' : '다름');
    }
    const html = renderToStaticMarkup(createElement(CheckRepositoryContext.Provider, { value: repository }, createElement(Probe)));
    expect(html).toContain('같음');
    expect(() => renderToStaticMarkup(createElement(Probe))).toThrow('CheckRepositoryContext가 없습니다.');
  });
});
