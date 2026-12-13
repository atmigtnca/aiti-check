import { CopyIcon } from './icons';
import type { AnalysisResult } from '../engine/pipeline';
import { hasDigestItems, hitDigest } from '../prompt/hitDigest';
import { useClipboard } from './useClipboard';

export function HitDigestCopy({ result, ignored }: { result: AnalysisResult; ignored: ReadonlySet<string> }) {
  const { copy } = useClipboard();
  return (
    <button
      type="button"
      className="btn btn--secondary btn--sm"
      onClick={() =>
        void copy(hitDigest(result, ignored), {
          done: '걸린 항목을 복사했습니다.',
          failed: '복사하지 못했습니다. 목록을 직접 선택해 복사해 주세요.',
        })
      }
      disabled={!hasDigestItems(result, ignored)}
    >
      <CopyIcon size={15} />
      걸린 항목 복사
    </button>
  );
}
