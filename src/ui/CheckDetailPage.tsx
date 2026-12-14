import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CopyIcon } from './icons';
import { useAuthState } from '../auth/useAuth';
import { type CheckRecord, duplicateDraft, formatDay } from '../history/checkModel';
import { describeCheckError } from '../history/checkRepository';
import { useCheckRepository } from '../history/useChecks';
import type { Rule, Span } from '../engine/types';
import { reanalyzeRecord, roundRemaining } from '../history/recordAnalysis';
import { detailHits, hitCountNotice, ruleGroups } from '../history/detailHits';
import { describeRoundTrend, formatDelta, formatRate, roundDraftOf, roundTrend } from '../history/rounds';
import { roundSentenceView } from '../history/roundSentenceView';
import { useUserRules } from '../rules/useUserRules';
import { hasDigestItems, hitDigest } from '../prompt/hitDigest';
import { rewritePrompt } from '../prompt/rewritePrompt';
import { useLoadable } from '../history/useLoadable';
import { useStore } from '../state/useAnalysisStore';
import { compare } from '../compare/engineCompare';
import { Disclosure } from './Disclosure';
import { Highlighter } from './Highlighter';
import { HighlightLegend } from './HighlightLegend';
import { HitRow } from './HitRow';
import { LoadFailure } from './LoadFailure';
import { flashOnce, markId } from './markAnchor';
import { ReportDownload } from './ReportDownload';
import { useDocumentTitle } from './documentTitle';
import { useClipboard } from './useClipboard';
import { useToast } from './toast';
import { scoreText } from './scoreText';
import { plainPrescription } from './spanLevel';
import { analyze } from '../engine/pipeline';
import './rounds.css';

const NO_IGNORED: ReadonlySet<string> = new Set();

export function CheckDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuthState();
  const repository = useCheckRepository();
  const { state, retry } = useLoadable(
    user ? () => repository.get(user.uid, id) : null,
    [repository, user, id],
    describeCheckError,
  );
  const record = state.status === 'ready' ? state.value : null;
  const [edited, setEdited] = useState<{ id: string; record: CheckRecord } | null>(null);
  const shown = record && edited?.id === record.id ? edited.record : record;
  useDocumentTitle(shown ? shown.title : '기록 상세');

  if (!user) return null;

  return (
    <section className="panel panel--flat">
      <div className="panel-head">
        <h2>기록 상세</h2>
        <Link className="btn btn--secondary btn--sm" to="/me">
          목록으로
        </Link>
      </div>
      {state.status === 'loading' && <p className="muted">기록을 불러오는 중…</p>}
      {state.status === 'error' && <LoadFailure message={state.message} code={state.code} onRetry={retry} />}
      {state.status === 'ready' && record === null && (
        <>
          <p className="muted">기록을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.</p>
          <Link className="btn btn--secondary btn--sm" to="/me">
            목록으로
          </Link>
        </>
      )}
      {shown && (
        <RecordView key={shown.id} record={shown} uid={user.uid} onSaved={(next) => setEdited({ id: next.id, record: next })} />
      )}
    </section>
  );
}

function RecordView({ record, uid, onSaved }: { record: CheckRecord; uid: string; onSaved: (next: CheckRecord) => void }) {
  const navigate = useNavigate();
  const store = useStore();
  const userRules = useUserRules();
  const { copy } = useClipboard();
  const analysis = useMemo(() => reanalyzeRecord(record, userRules), [record, userRules]);
  const hits = detailHits(record, analysis.doc.sentences());
  const groups = useMemo(() => (hits.source === 'current' ? ruleGroups(hits.hits) : []), [hits]);
  const prompt = useMemo(() => rewritePrompt(analysis), [analysis]);
  const [showMarks, setShowMarks] = useState(false);
  const [pendingJump, setPendingJump] = useState<{ span: Span; sentence: number } | null>(null);
  useEffect(() => {
    if (!pendingJump) return;
    const target = document.getElementById(markId(pendingJump.span)) ?? document.getElementById(`sentence-${pendingJump.sentence}`);
    flashOnce(target);
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setPendingJump(null);
  }, [pendingJump]);

  return (
    <>
      <div className="record-head">
        <h3>
          {record.title}
          {record.archived && <span className="badge record-archived"> 보관됨</span>}
        </h3>
        <p className="muted">
          {record.genre} · {formatDay(record.createdAt)} 저장 · {formatDay(record.updatedAt)} 수정
        </p>
        <div className="score-hero">
          <div>
            <p className="score-counts">점수</p>
            <div className="score-amount">
              <span className="score-value">{scoreText(record.score)}</span>
              <span className="score-unit">/ 100자</span>
            </div>
          </div>
          <div className="score-grade">
            <span className="score-grade-label">등급</span>
            <span className={`grade-badge grade-${record.grade}`}>{record.grade}</span>
          </div>
          <p className="score-counts">걸린 곳 {record.hitCount}개</p>
          <div className="score-actions">
            <ReportDownload result={analysis} meta={{ title: record.title, memo: record.memo }} />
          </div>
        </div>
      </div>

      <section className="detail-section">
        <h3>원문</h3>
        <p className="original">{record.text}</p>
        <Disclosure
          className="stored-highlight"
          label={`원문에서 걸린 곳 보기 (${hits.currentCount}곳)`}
          open={showMarks}
          onOpenChange={setShowMarks}
        >
          <HighlightLegend />
          <Highlighter result={analysis} ignored={NO_IGNORED} pickable={false} />
        </Disclosure>
        <div className="row">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() =>
              void copy(record.text, {
                done: '원문을 복사했습니다.',
                failed: '복사하지 못했습니다. 원문을 직접 선택해 복사해 주세요.',
              })
            }
          >
            <CopyIcon size={15} />
            원문 복사
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() =>
              void copy(prompt, {
                done: '프롬프트를 복사했습니다.',
                failed: '복사하지 못했습니다. 프롬프트를 직접 선택해 복사해 주세요.',
              })
            }
          >
            <CopyIcon size={15} />
            고쳐 쓰기 프롬프트 복사
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() =>
              void copy(hitDigest(analysis), {
                done: '지금 규칙으로 걸린 항목을 복사했습니다.',
                failed: '복사하지 못했습니다. 걸린 항목을 직접 선택해 복사해 주세요.',
              })
            }
            disabled={!hasDigestItems(analysis)}
          >
            <CopyIcon size={15} />
            걸린 항목 복사
          </button>
        </div>
      </section>

      <section className="detail-section">
        <h3>걸린 항목</h3>
        <p className="muted" data-testid="detail-hit-notice">
          {hitCountNotice(hits)}
        </p>
        {groups.length > 1 && (
          <Disclosure className="rule-groups" label={`규칙 ${groups.length}가지 ${hits.currentCount}곳을 묶어 보기`}>
            <ul>
              {groups.map((group) => (
                <li key={group.ruleId}>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    data-testid={`detail-group-${group.ruleId}`}
                    onClick={() => {
                      setShowMarks(true);
                      setPendingJump({ span: group.first.span, sentence: group.first.sentence });
                    }}
                  >
                    {group.name} {group.count}곳
                  </button>
                  <div className="rx">{plainPrescription(group.first.span.prescription)}</div>
                </li>
              ))}
            </ul>
          </Disclosure>
        )}
        {hits.source === 'stored' && hits.hits.length > 0 && (
          <ol className="hits">
            {hits.hits.map((hit, index) => (
              <li key={`${hit.ruleId}-${index}`}>
                문장 {hit.sentence} · {hit.label}
              </li>
            ))}
          </ol>
        )}
        {hits.source === 'current' && hits.hits.length > 0 && (
          <ol className="hits">
            {hits.hits.map((hit) => (
              <HitRow
                key={markId(hit.span)}
                sentence={hit.sentence}
                span={hit.span}
                onJump={() => {
                  setShowMarks(true);
                  setPendingJump({ span: hit.span, sentence: hit.sentence });
                }}
              />
            ))}
          </ol>
        )}
        {analysis.warnings.length > 0 && (
          <>
            <h3>문서 경고</h3>
            <ul className="warnings" data-testid="detail-warnings">
              {analysis.warnings.map((warning) => (
                <li key={warning.id}>
                  {warning.name}: {warning.message}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <RoundPanel record={record} uid={uid} rules={userRules} />

      {record.archived ? (
        <p className="muted">보관한 기록은 제목·메모를 바꿀 수 없습니다. 삭제하거나 복제할 수 있습니다.</p>
      ) : (
        <TitleEditor record={record} uid={uid} onSaved={onSaved} />
      )}
      <div className="row detail-actions">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => {
            store.recheck(record.text, record.genre);
            navigate('/');
          }}
        >
          다시 검사
        </button>
        <DuplicateAction record={record} uid={uid} />
        {!record.archived && <ArchiveAction record={record} uid={uid} onSaved={onSaved} />}
        <DeleteAction record={record} uid={uid} />
      </div>
    </>
  );
}

function TitleEditor({ record, uid, onSaved }: { record: CheckRecord; uid: string; onSaved: (next: CheckRecord) => void }) {
  const repository = useCheckRepository();
  const { notify } = useToast();
  const [title, setTitle] = useState(record.title);
  const [memo, setMemo] = useState(record.memo);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage(null);
    try {
      const next = await repository.update(uid, record.id, { title, memo });
      onSaved(next);
      notify('저장되었습니다.');
    } catch (caught) {
      setMessage({ tone: 'warn', text: describeCheckError(caught) });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="editor" onSubmit={(event) => void submit(event)}>
      <h3>제목·메모 수정</h3>
      <label htmlFor="record-title">제목</label>
      <input id="record-title" value={title} onChange={(event) => setTitle(event.target.value)} />
      <label htmlFor="record-memo">메모</label>
      <textarea id="record-memo" rows={3} value={memo} onChange={(event) => setMemo(event.target.value)} />
      {message && (
        <p role={message.tone === 'warn' ? 'alert' : 'status'} className={message.tone}>
          {message.text}
        </p>
      )}
      <button type="submit" className="btn btn--secondary" disabled={pending}>
        {pending ? '저장 중…' : '제목·메모 저장'}
      </button>
    </form>
  );
}

function RoundPanel({ record, uid, rules }: { record: CheckRecord; uid: string; rules: readonly Rule[] }) {
  const repository = useCheckRepository();
  const { notify } = useToast();
  const { state, retry, change } = useLoadable(
    () => repository.listRounds(uid, record.id),
    [repository, uid, record.id],
    describeCheckError,
  );
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [removePending, setRemovePending] = useState(false);
  const [openDiff, setOpenDiff] = useState<string | null>(null);
  const preview = useMemo(
    () => (text.trim() === '' ? null : compare(record.text, text, record.genre, rules)),
    [record.text, record.genre, text, rules],
  );
  const rounds = state.status === 'ready' ? state.value : [];
  const trend = useMemo(() => roundTrend(rounds), [rounds]);
  const latestRound = rounds[rounds.length - 1];
  const remaining = useMemo(
    () => (latestRound ? roundRemaining(latestRound.text, record.genre, rules) : null),
    [latestRound, record.genre, rules],
  );
  const remainingNames = useMemo(() => {
    if (!latestRound || !remaining) return [];
    const nameById = new Map(analyze(latestRound.text, record.genre, undefined, rules).spans.map((span) => [span.ruleId, span.name]));
    return remaining.ruleIds.flatMap((id) => nameById.get(id) ?? []);
  }, [latestRound, remaining, record.genre, rules]);
  const trendLine = trend
    ? describeRoundTrend({
        ...trend,
        firstScore: Math.round(trend.firstScore * 10) / 10,
        latestScore: Math.round(trend.latestScore * 10) / 10,
        delta: Math.round(trend.delta * 10) / 10,
        bestScore: Math.round(trend.bestScore * 10) / 10,
      })
    : null;

  async function removeRound(roundId: string): Promise<void> {
    if (removePending) return;
    setRemovePending(true);
    setMessage(null);
    try {
      await repository.removeRound(uid, record.id, roundId);
      change((list) => list.filter((round) => round.id !== roundId));
      setRemoving(null);
      notify('회차를 지웠습니다. 추이와 개선 횟수에서 빠졌습니다.');
    } catch (caught) {
      setMessage({ tone: 'warn', text: describeCheckError(caught) });
    } finally {
      setRemovePending(false);
    }
  }

  async function save(): Promise<void> {
    if (!preview || pending) return;
    setPending(true);
    setMessage(null);
    try {
      const saved = await repository.saveRound(uid, record.id, roundDraftOf(preview, text));
      change((list) => [...list.filter((round) => round.id !== saved.id), saved]);
      setText('');
      notify('2차 비교를 회차로 저장했습니다.');
    } catch (caught) {
      setMessage({ tone: 'warn', text: describeCheckError(caught) });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="rounds-panel">
      <h3>2차 비교 회차</h3>
      {state.status === 'loading' && <p className="muted">회차를 불러오는 중…</p>}
      {state.status === 'error' && <LoadFailure message={state.message} code={state.code} onRetry={retry} />}
      {state.status === 'ready' && rounds.length === 0 && <p className="muted">아직 저장한 회차가 없습니다.</p>}
      {rounds.length > 0 && (
        <ol className="rounds">
          {rounds.map((round, index) => (
            <li key={round.id}>
              <p>
                {index + 1}회차 · {scoreText(round.beforeScore)}→{scoreText(round.afterScore)}점({formatDelta(Math.round(round.scoreDelta * 10) / 10)}) · 변경률{' '}
                {formatRate(round.changeRate, round.changeRateEstimated)} · {round.changeLevel}
                {round.improved ? ' · 개선' : ''}
              </p>
              <Disclosure label="고친 글 보기">
                <p className="original">{round.text}</p>
              </Disclosure>
              <RoundSentenceChanges
                original={record.text}
                revised={round.text}
                index={index + 1}
                open={openDiff === round.id}
                onToggle={() => setOpenDiff(openDiff === round.id ? null : round.id)}
              />
              {removing === round.id ? (
                <div className="row" role="group" aria-label={`${index + 1}회차 삭제 확인`}>
                  <p className="muted">이 회차를 지우면 추이와 개선 횟수에서 빠집니다. 되돌릴 수 없습니다.</p>
                  <button type="button" className="btn btn--danger" onClick={() => void removeRound(round.id)} disabled={removePending}>
                    삭제
                  </button>
                  <button type="button" className="btn btn--secondary" onClick={() => setRemoving(null)} disabled={removePending}>
                    취소
                  </button>
                </div>
              ) : (
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setRemoving(round.id)}>
                  {index + 1}회차 삭제
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {trend && (
        <div className="round-trend" data-testid="round-trend">
          <p>{trendLine}</p>
          <p className="muted">
            가장 낮은 점수는 {trend.bestIndex}회차 {scoreText(trend.bestScore)}점 · 개선 판정 {trend.improvedCount}회
          </p>
          {remaining &&
            (remaining.hitCount === 0 ? (
              <p className="muted">마지막 회차에는 지금 규칙으로 걸린 곳이 없습니다.</p>
            ) : (
              <p className="muted">
                마지막 회차에 지금 규칙으로 {remaining.hitCount}곳이 남았습니다{remainingNames.length > 0 ? `: ${remainingNames.join(', ')}` : ''}
              </p>
            ))}
        </div>
      )}
      <label htmlFor="round-text">2차 비교할 고친 글</label>
      <textarea id="round-text" rows={5} value={text} onChange={(event) => setText(event.target.value)} />
      {preview && (
        <p className="muted" data-testid="round-preview">
          점수 {scoreText(preview.before.score.per100)}→{scoreText(preview.after.score.per100)}점({formatDelta(Math.round(preview.scoreDelta * 10) / 10)}) · 변경률{' '}
          {formatRate(preview.changeRate, preview.changeRateEstimated)} · {preview.changeLevel}
          {preview.improved ? ' · 개선' : ''}
        </p>
      )}
      {message && (
        <p role={message.tone === 'warn' ? 'alert' : 'status'} className={message.tone}>
          {message.text}
        </p>
      )}
      <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={!preview || pending}>
        {pending ? '저장 중…' : '회차로 저장'}
      </button>
    </section>
  );
}

function RoundSentenceChanges({
  original,
  revised,
  index,
  open,
  onToggle,
}: {
  original: string;
  revised: string;
  index: number;
  open: boolean;
  onToggle: () => void;
}) {
  const view = useMemo(() => roundSentenceView(original, revised), [original, revised]);
  if (view.total === 0) return <p className="muted">{index}회차는 원문과 문장이 같습니다.</p>;
  return (
    <div className="round-changes" data-testid={`round-changes-${index}`}>
      <button
        type="button"
        className="btn btn--secondary btn--sm"
        aria-expanded={open}
        aria-controls={`round-changes-${index}-list`}
        aria-label={`${index}회차 달라진 문장 보기`}
        onClick={onToggle}
      >
        {open ? '달라진 문장 접기' : '달라진 문장 보기'}
      </button>
      <p className="muted">{view.summary}</p>
      {open && (
        <ol className="round-changes-list" id={`round-changes-${index}-list`}>
          {view.rows.map((row) => (
            <li key={row.index} data-testid={`round-sentence-${row.index}`}>
              <p className="muted">{row.before === '' ? '원문에 없는 문장' : `원문 · ${row.before}`}</p>
              <p>{row.after === '' ? '고친 글에서 빠진 문장' : `고친 글 · ${row.after}`}</p>
              <p className="muted">
                문장 {row.index} · {row.label}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function ArchiveAction({ record, uid, onSaved }: { record: CheckRecord; uid: string; onSaved: (next: CheckRecord) => void }) {
  const repository = useCheckRepository();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function archive(): Promise<void> {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      onSaved(await repository.archive(uid, record.id));
    } catch (caught) {
      setError(describeCheckError(caught));
      setPending(false);
    }
  }

  if (!confirming) {
    return (
      <button type="button" className="btn btn--ghost" onClick={() => setConfirming(true)}>
        보관
      </button>
    );
  }

  return (
    <div className="confirm" role="group" aria-label="보관 확인">
      <p>보관하면 제목·메모를 바꿀 수 없습니다. 삭제와 복제만 됩니다.</p>
      <button type="button" className="btn btn--primary" onClick={() => void archive()} disabled={pending}>
        {pending ? '보관 중…' : '보관'}
      </button>
      <button type="button" className="btn btn--secondary" onClick={() => setConfirming(false)} disabled={pending}>
        취소
      </button>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
    </div>
  );
}

function DuplicateAction({ record, uid }: { record: CheckRecord; uid: string }) {
  const repository = useCheckRepository();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function duplicate(): Promise<void> {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const copy = await repository.create(uid, duplicateDraft(record));
      navigate(`/me/${copy.id}`);
    } catch (caught) {
      setError(describeCheckError(caught));
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className="btn btn--ghost" onClick={() => void duplicate()} disabled={pending}>
        {pending ? '복제 중…' : '복제'}
      </button>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
    </>
  );
}

function DeleteAction({ record, uid }: { record: CheckRecord; uid: string }) {
  const repository = useCheckRepository();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
    else if (wasConfirming.current) triggerRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  async function remove(): Promise<void> {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await repository.remove(uid, record.id);
      notify('기록을 삭제했습니다.');
      navigate('/me', { replace: true });
    } catch (caught) {
      setError(describeCheckError(caught));
      setPending(false);
    }
  }

  if (!confirming) {
    return (
      <button ref={triggerRef} type="button" className="btn btn--danger" onClick={() => setConfirming(true)}>
        삭제
      </button>
    );
  }

  return (
    <div
      className="confirm"
      role="group"
      aria-label="삭제 확인"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !pending) setConfirming(false);
      }}
    >
      <p>정말 삭제할까요? 되돌릴 수 없습니다.</p>
      <button ref={confirmRef} type="button" className="btn btn--danger-solid" onClick={() => void remove()} disabled={pending}>
        {pending ? '삭제 중…' : '삭제'}
      </button>
      <button type="button" className="btn btn--secondary" onClick={() => setConfirming(false)} disabled={pending}>
        취소
      </button>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
    </div>
  );
}
