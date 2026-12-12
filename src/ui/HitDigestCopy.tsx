import type { AnalysisResult } from '../engine/pipeline';
import { hitDigest } from '../prompt/hitDigest';
import { spanKey } from '../prompt/promptBuilder';
import { useClipboard } from './useClipboard';

export function HitDigestCopy({ result, ignored }: { result: AnalysisResult; ignored: ReadonlySet<string> }) {
  const { status, copy } = useClipboard();
  const visible = result.spans.some((span) => !ignored.has(spanKey(span)));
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
        disabled={!visible}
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
