import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthState } from '../auth/useAuth';
import { compareDigest } from '../compare/compareDigest';
import type { Comparison } from '../compare/compare';
import { CompareSummary } from './CompareSummary';
import { remainingRules } from '../compare/remaining';
import { ignoringRule, visibleResult } from '../engine/ignored';
import { describeSentenceDiff, sentenceChangeLabel, sentenceDiff } from '../compare/sentenceDiff';
import { MAX_TEXT_LENGTH } from '../history/checkModel';
import { draftOf } from '../history/draft';
import { describeCheckError } from '../history/checkRepository';
import { saveFieldMessage, saveFieldProblem, withSaveFields } from '../history/saveFields';
import { useCheckRepository } from '../history/useChecks';
import { rewritePrompt } from '../prompt/rewritePrompt';
import type { AnalysisState } from '../state/analysisStore';
import { useStore } from '../state/useAnalysisStore';
import { Highlighter } from './Highlighter';
import { SaveFields } from './SaveFields';
import { useClipboard } from './useClipboard';

const NO_IGNORED: ReadonlySet<string> = new Set();

export function ComparePanel({ state }: { state: AnalysisState }) {
  const store = useStore();
  const c = state.comparison;
  const [ignoredFor, setIgnoredFor] = useState<{ after: Comparison['after']; ignored: ReadonlySet<string> } | null>(null);
  const afterIgnored = c && ignoredFor?.after === c.after ? ignoredFor.ignored : NO_IGNORED;
  const visibleAfter = useMemo(() => (c ? visibleResult(c.after, afterIgnored) : null), [c, afterIgnored]);
  const shown = useMemo(() => {
    if (!c || !visibleAfter || visibleAfter === c.after) return c;
    const scoreDelta = Math.round((visibleAfter.score.per100 - c.before.score.per100) * 100) / 100;
    return { ...c, after: visibleAfter, scoreDelta, improved: scoreDelta < 0 && c.meaningChanges.length === 0 };
  }, [c, visibleAfter]);
  const remaining = visibleAfter ? remainingRules(visibleAfter) : [];
  const diff = useMemo(
    () =>
      c
        ? sentenceDiff(
            c.before.doc.sentences().map((sentence) => sentence.text),
            c.after.doc.sentences().map((sentence) => sentence.text),
          )
        : null,
    [c],
  );
  const { status: copyStatus, copy } = useClipboard();
  const { status, user } = useAuthState();
  const repository = useCheckRepository();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ id: string; after: AnalysisState['result'] } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [memo, setMemo] = useState('');
  const savedThis = saved !== null && saved.after === c?.after;
  const problem = saveFieldProblem(title, memo);
  const metadataMessage = saveFieldMessage(problem);
  const tooLong = (c?.after.text.length ?? 0) > MAX_TEXT_LENGTH;
  const saveRevised = async (): Promise<void> => {
    if (!user || !c || saving || problem !== null || tooLong) return;
    setSaving(true);
    setSaveError(null);
    try {
      const record = await repository.create(user.uid, withSaveFields(draftOf(c.after, c.after.text), title, memo));
      setSaved({ id: record.id, after: c.after });
      setTitle('');
      setMemo('');
    } catch (caught) {
      setSaveError(describeCheckError(caught));
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="card">
      <h2>전후 비교</h2>
      <textarea
        value={state.revised}
        onChange={(e) => store.setRevised(e.target.value)}
        rows={6}
        placeholder="AI가 고쳐 온 글을 붙여 넣으세요."
        aria-label="고친 글"
      />
      <button type="button" onClick={() => store.compareRevised()} disabled={!state.revised.trim() || !state.text.trim()}>
        비교
      </button>
      {c && (
        <div className="compare" data-testid="compare-result">
          <p>
            점수 {c.before.score.per100} → {c.after.score.per100} ({c.scoreDelta > 0 ? '+' : ''}
            {c.scoreDelta}) · 변경률 {c.changeRateEstimated ? '약 ' : ''}
            {Math.round(c.changeRate * 100)}%{' '}
            {c.changeLevel !== '정상' && <span className="warn">{c.changeLevel === '과윤문' ? '과윤문(50% 초과)' : '변경 많음(30% 초과)'}</span>}
          </p>
          <p>{shown?.improved ? <span className="good">개선</span> : <span className="warn">개선으로 보지 않음</span>}</p>
          <CompareSummary comparison={shown ?? c} />
          {c.meaningChanges.length > 0 && (
            <div className="warn">
              <p>의미 변경 의심</p>
              <ul className="meaning-changes">
                {c.meaningChanges.map((m) => (
                  <li key={`${m.kind}:${m.original}`}>
                    {m.kind} "{m.original}"
                    {m.sentence && (
                      <span className="muted">
                        {' '}
                        · 문장 {m.sentence.index}: {m.sentence.before}
                        {m.sentence.after === null ? ' (고친 글에 같은 자리 문장이 없습니다)' : ` → ${m.sentence.after}`}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {c.newRestoreTells.length > 0 && (
            <p className="warn">새로 생긴 AI 티: {c.newRestoreTells.map((t) => `${t.text}(${t.ruleId})`).join(', ')}</p>
          )}
          {c.warningDeltas.length > 0 && (
            <p>
              문서 신호:{' '}
              {c.warningDeltas.map((delta, index) => (
                <span key={delta.id} className={delta.after < delta.before ? 'good' : 'warn'}>
                  {index > 0 ? ' · ' : ''}
                  {delta.name} {delta.before}→{delta.after}
                </span>
              ))}
            </p>
          )}
          {diff && diff.changedCount + diff.removedCount + diff.addedCount > 0 && (
            <details className="compare-sentences" data-testid="compare-sentences">
              <summary>문장별로 바뀐 곳 보기 ({describeSentenceDiff(diff)})</summary>
              <ol>
                {diff.pairs
                  .filter((pair) => pair.kind !== '같음')
                  .map((pair) => (
                    <li key={pair.index} data-testid={`sentence-diff-${pair.index}`}>
                      <p className="muted">{pair.before ? `원문 · ${pair.before}` : '원문에 없는 문장'}</p>
                      <p>{pair.after ? `고친 글 · ${pair.after}` : '고친 글에서 빠진 문장'}</p>
                      <p className="muted">
                        문장 {pair.index} · {sentenceChangeLabel(pair)}
                      </p>
                    </li>
                  ))}
              </ol>
            </details>
          )}
          <p>줄어든 항목: {c.reduced.map((d) => `${d.ruleId} ${d.before}→${d.after}`).join(', ') || '없음'}</p>
          <p>새로 생긴 항목: {c.added.map((d) => `${d.ruleId} ${d.before}→${d.after}`).join(', ') || '없음'}</p>
          <div className="row">
            <button
              type="button"
              onClick={() =>
                void copy(compareDigest(shown ?? c, afterIgnored), {
                  done: '비교 결과를 복사했습니다.',
                  failed: '복사하지 못했습니다. 비교 결과를 직접 선택해 복사해 주세요.',
                })
              }
            >
              비교 결과 복사
            </button>
            {visibleAfter && visibleAfter.spans.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  void copy(rewritePrompt(visibleAfter, { target: state.target, intensity: state.intensity }), {
                    done: '남은 곳 프롬프트를 복사했습니다.',
                    failed: '복사하지 못했습니다. 남은 곳 프롬프트를 직접 선택해 복사해 주세요.',
                  })
                }
              >
                남은 곳 프롬프트 복사
              </button>
            )}
            {copyStatus && (
              <p role={copyStatus.tone === 'warn' ? 'alert' : 'status'} className={copyStatus.tone}>
                {copyStatus.text}
              </p>
            )}
          </div>
          <p data-testid="compare-remaining">
            {remaining.length === 0
              ? visibleAfter && visibleAfter.spans.length === 0 && afterIgnored.size > 0
                ? '남은 AI 티를 모두 무시했습니다. 무시한 지적은 프롬프트와 복사문에서 빠집니다.'
                : '고친 글에 남은 AI 티가 없습니다.'
              : `남은 걸린 곳 ${visibleAfter?.spans.length ?? 0}개 · ${remaining.map((rule) => `${rule.ruleId} ${rule.name} ${rule.count}회`).join(' · ')}`}
          </p>
          {(remaining.length > 0 || afterIgnored.size > 0) && (
            <div className="row compare-ignore" data-testid="compare-ignore">
              {remaining.map((rule) => (
                <button
                  key={rule.ruleId}
                  type="button"
                  onClick={() =>
                    setIgnoredFor({ after: c.after, ignored: ignoringRule(afterIgnored, c.after.spans, rule.ruleId) })
                  }
                >
                  {rule.ruleId} {rule.count}회 모두 무시
                </button>
              ))}
              {afterIgnored.size > 0 && (
                <button type="button" onClick={() => setIgnoredFor({ after: c.after, ignored: NO_IGNORED })}>
                  무시한 지적 {afterIgnored.size}곳 되살리기
                </button>
              )}
            </div>
          )}
          {visibleAfter && visibleAfter.spans.length > 0 && (
            <details className="compare-highlight">
              <summary>고친 글에서 남은 곳 보기</summary>
              <Highlighter result={c.after} ignored={afterIgnored} pickable={false} />
            </details>
          )}
          {status === 'signedIn' && (
            <>
              <SaveFields
                idPrefix="compare"
                titleLabel="고친 글 제목"
                memoLabel="고친 글 메모"
                titlePlaceholder="비우면 고친 글 앞 30자"
                memoPlaceholder="나중에 찾을 말"
                title={title}
                memo={memo}
                onTitle={setTitle}
                onMemo={setMemo}
              />
              <div className="row">
                <button type="button" onClick={() => void saveRevised()} disabled={saving || savedThis || problem !== null || tooLong}>
                  {saving ? '저장 중…' : '고친 글 저장'}
                </button>
                {savedThis && saved && <Link to={`/me/${saved.id}`}>고친 글 기록에서 보기</Link>}
              </div>
              {metadataMessage && (
                <p role="alert" className="warn">
                  {metadataMessage}
                </p>
              )}
              {tooLong && (
                <p role="alert" className="warn">
                  고친 글이 {MAX_TEXT_LENGTH.toLocaleString('en-US')}자를 넘어 저장할 수 없습니다.{' '}
                  <span className="muted">({c.after.text.length.toLocaleString('en-US')}자)</span>
                </p>
              )}
              {saveError && (
                <p role="alert" className="warn">
                  {saveError}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
