import { useNavigate } from 'react-router-dom';
import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';
import { ToggleIgnoreCommand } from '../state/commands';
import { useStore } from '../state/useAnalysisStore';
import { flashOnce, hitId, markId } from './markAnchor';
import { HitRow } from './HitRow';

export function HitList({ result, ignored }: { result: AnalysisResult; ignored: ReadonlySet<string> }) {
  const store = useStore();
  const navigate = useNavigate();
  const jump = (span: Span, sentence: number) => {
    const target = document.getElementById(markId(span)) ?? document.getElementById(`sentence-${sentence}`);
    flashOnce(target);
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  if (!result.spans.length) return <p className="muted">걸린 곳이 없습니다.</p>;
  return (
    <ol className="hits">
      {result.doc.sentences().flatMap((s) =>
        s.spans().map((span) => {
          const key = spanKey(span);
          const off = ignored.has(key);
          const toggle = () => store.history.run(new ToggleIgnoreCommand(store, key));
          return (
            <HitRow
              key={key}
              anchorId={hitId(span)}
              sentence={s.index}
              span={span}
              ignored={off}
              onJump={() => jump(span, s.index)}
              action={
                <button type="button" onClick={toggle}>
                  {off ? '되살리기' : '무시'}
                </button>
              }
            />
          );
        }),
      )}
    </ol>
  );
}
