import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthState } from '../auth/useAuth';
import type { AnalysisResult } from '../engine/pipeline';
import { MAX_MEMO_LENGTH, MAX_TEXT_LENGTH, MAX_TITLE_LENGTH } from '../history/checkModel';
import { describeCheckError } from '../history/checkRepository';
import { draftOf } from '../history/draft';
import { useCheckRepository } from '../history/useChecks';
import { useAnalysisState } from '../state/useAnalysisStore';

export function SavePanel({ result }: { result: AnalysisResult | null }) {
  const { status, user } = useAuthState();
  const state = useAnalysisState();
  const repository = useCheckRepository();
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState<{ id: string; result: AnalysisResult } | null>(null);
  const alreadySaved = saved !== null && saved.result === result;
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [memo, setMemo] = useState('');
  const tooLong = state.text.length > MAX_TEXT_LENGTH;
  const titleTooLong = title.length > MAX_TITLE_LENGTH;
  const memoTooLong = memo.length > MAX_MEMO_LENGTH;
  const metadataInvalid = titleTooLong || memoTooLong;

  if (status !== 'signedIn' || !user) {
    return <p className="muted">로그인하면 저장할 수 있습니다.</p>;
  }

  const uid = user.uid;

  async function save(): Promise<void> {
    if (pending || tooLong || metadataInvalid || !result) return;
    setPending(true);
    setError(null);
    try {
      const draft = draftOf(result, state.text);
      const record = await repository.create(uid, { ...draft, title: title.trim() === '' ? draft.title : title, memo });
      setSaved({ id: record.id, result });
      setTitle('');
      setMemo('');
    } catch (caught) {
      setError(describeCheckError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="save-panel">
      <div className="save-fields">
        <label htmlFor="save-title">저장할 제목</label>
        <input id="save-title" value={title} placeholder="비우면 원문 앞 30자" onChange={(event) => setTitle(event.target.value)} aria-describedby="save-title-count" />
        <p id="save-title-count" className={`muted char-count${titleTooLong ? ' warn' : ''}`} aria-live="polite">
          제목 {title.length}자 / {MAX_TITLE_LENGTH}자
        </p>
        <label htmlFor="save-memo">저장할 메모</label>
        <input id="save-memo" value={memo} placeholder="나중에 찾을 말" onChange={(event) => setMemo(event.target.value)} aria-describedby="save-memo-count" />
        <p id="save-memo-count" className={`muted char-count${memoTooLong ? ' warn' : ''}`} aria-live="polite">
          메모 {memo.length}자 / {MAX_MEMO_LENGTH}자
        </p>
      </div>
      <div className="row">
        <button type="button" className="primary" onClick={() => void save()} disabled={pending || tooLong || metadataInvalid || !result || alreadySaved}>
          {pending ? '저장 중…' : '기록 저장'}
        </button>
        {alreadySaved && saved && (
          <span>
            <span className="good">저장됨</span> · <Link to={`/me/${saved.id}`}>내 기록에서 보기</Link>
          </span>
        )}
      </div>
      {metadataInvalid && (
        <p role="alert" className="warn">
          {titleTooLong ? `제목은 ${MAX_TITLE_LENGTH}자까지 쓸 수 있습니다.` : `메모는 ${MAX_MEMO_LENGTH}자까지 쓸 수 있습니다.`}
        </p>
      )}
      {tooLong && (
        <p role="alert" className="warn">
          원문이 20,000자를 넘어 저장할 수 없습니다.{' '}
          <span className="muted">({state.text.length.toLocaleString('en-US')}자)</span>
        </p>
      )}
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
    </div>
  );
}
