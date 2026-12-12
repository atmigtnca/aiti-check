import type { AnalysisResult } from '../engine/pipeline';
import { spanKey } from '../prompt/promptBuilder';
import { ToggleIgnoreCommand } from '../state/commands';
import { useStore } from '../state/useAnalysisStore';

export function HitList({ result, ignored }: { result: AnalysisResult; ignored: ReadonlySet<string> }) {
  const store = useStore();
  const jump = (n: number) => {
    const el = document.getElementById(`sentence-${n}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.classList.add('flash');
    setTimeout(() => el?.classList.remove('flash'), 1200);
  };
  if (!result.spans.length) return <p className="muted">걸린 곳이 없습니다.</p>;
  return (
    <ol className="hits">
      {result.doc.sentences().flatMap((s) =>
        s.spans().map((span) => {
          const key = spanKey(span);
          const off = ignored.has(key);
          return (
            <li key={key} className={off ? 'ignored' : ''}>
              <button type="button" className="link" onClick={() => jump(s.index)}>
                문장 {s.index} · <b>{span.text}</b> · {span.ruleId} {span.name}
                {span.severity ? ` [${span.severity}]` : span.tier === 'change' ? ' [우선]' : ' [조건부]'}
              </button>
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
