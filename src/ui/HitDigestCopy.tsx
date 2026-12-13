import type { AnalysisResult } from '../engine/pipeline';
import { hasDigestItems, hitDigest } from '../prompt/hitDigest';
import { useClipboard } from './useClipboard';

export function HitDigestCopy({ result, ignored }: { result: AnalysisResult; ignored: ReadonlySet<string> }) {
  const { status, copy } = useClipboard();
  return (
    <div className="row">
      <button
        type="button"
        onClick={() =>
          void copy(hitDigest(result, ignored), {
            done: '걸린 항목을 복사했습니다.',
            failed: '복사하지 못했습니다. 목록을 직접 선택해 복사해 주세요.',
          })
        }
        disabled={!hasDigestItems(result, ignored)}
      >
        걸린 항목 복사
      </button>
      {status && (
        <p role={status.tone === 'warn' ? 'alert' : 'status'} className={status.tone}>
          {status.text}
        </p>
      )}
    </div>
  );
}
