import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthState } from '../auth/useAuth';
import type { AnalysisResult } from '../engine/pipeline';
import { MAX_TEXT_LENGTH } from '../history/checkModel';
import { describeCheckError } from '../history/checkRepository';
import { draftOf } from '../history/draft';
import { saveFieldMessage, saveFieldProblem, withSaveFields } from '../history/saveFields';
import { useCheckRepository } from '../history/useChecks';
import { useAnalysisState } from '../state/useAnalysisStore';
import { useConnection } from '../state/useConnection';
import { SaveFields } from './SaveFields';
import { useToast } from './toast';

export function SavePanel({ result }: { result: AnalysisResult | null }) {
  const { status, user } = useAuthState();
  const state = useAnalysisState();
  const repository = useCheckRepository();
  const { notify } = useToast();
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState<{ id: string; result: AnalysisResult } | null>(null);
  const alreadySaved = saved !== null && saved.result === result;
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [memo, setMemo] = useState('');
  const offline = useConnection() === 'offline';
  const tooLong = state.text.length > MAX_TEXT_LENGTH;
  const problem = saveFieldProblem(title, memo);
  const metadataInvalid = problem !== null;
  const metadataMessage = saveFieldMessage(problem);

  if (status !== 'signedIn' || !user) {
    return (
      <Link className="btn btn--secondary" to="/login">
        로그인하고 기록 저장
      </Link>
    );
  }

  const uid = user.uid;

  async function save(): Promise<void> {
    if (pending || tooLong || metadataInvalid || !result || offline) return;
    setPending(true);
    setError(null);
    try {
      const record = await repository.create(uid, withSaveFields(draftOf(result, state.text), title, memo));
      setSaved({ id: record.id, result });
      setTitle('');
      setMemo('');
      notify('기록을 저장했습니다.');
    } catch (caught) {
      setError(describeCheckError(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="save-panel">
      <SaveFields
        idPrefix="save"
        titleLabel="저장할 제목"
        memoLabel="저장할 메모"
        titlePlaceholder="비우면 원문 앞 30자"
        memoPlaceholder="나중에 찾을 말"
        title={title}
        memo={memo}
        onTitle={setTitle}
        onMemo={setMemo}
      />
      <div className="row">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => void save()}
          disabled={pending || tooLong || metadataInvalid || !result || alreadySaved || offline}
        >
          {pending ? '저장 중…' : '기록 저장'}
        </button>
        {alreadySaved && saved && (
          <span>
            <span className="good">저장됨</span> ·{' '}
            <Link className="save-link" to={`/me/${saved.id}`}>
              내 기록에서 보기
            </Link>
          </span>
        )}
      </div>
      {metadataMessage && (
        <p role="alert" className="warn">
          {metadataMessage}
        </p>
      )}
      {offline && (
        <p role="status" className="muted">
          연결이 끊겨 있습니다. 연결이 돌아오면 기록을 저장할 수 있습니다.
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
