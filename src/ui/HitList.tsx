import { Link } from 'react-router-dom';
import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';
import { ToggleIgnoreCommand } from '../state/commands';
import { useStore } from '../state/useAnalysisStore';
import { flashOnce, hitId, markId } from './markAnchor';

export function HitList({ result, ignored }: { result: AnalysisResult; ignored: ReadonlySet<string> }) {
  const store = useStore();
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
          return (
            <li key={key} id={hitId(span)} tabIndex={-1} className={off ? 'ignored' : ''}>
              <button type="button" className="link" aria-controls={markId(span)} onClick={() => jump(span, s.index)}>
                문장 {s.index} · <b>{span.text}</b>
              </button>{' '}
              {span.source === 'custom' ? (
                <span className="rule-link">내 규칙 {span.name}</span>
              ) : (
                <Link className="rule-link" to={`/rules?rule=${encodeURIComponent(span.ruleId)}`} target="_blank" rel="noreferrer">
                  {span.ruleId} {span.name}
                </Link>
              )}
              {span.severity ? ` [${span.severity}]` : span.tier === 'change' ? ' [우선]' : ' [조건부]'}
              <div className="rx">{span.prescription}</div>
              {span.keepWhen && <div className="keep">둘 때: {span.keepWhen}</div>}
              <button type="button" onClick={() => store.history.run(new ToggleIgnoreCommand(store, key))}>
                {off ? '되살리기' : '무시'}
              </button>
            </li>
          );
        }),
      )}
    </ol>
  );
}
