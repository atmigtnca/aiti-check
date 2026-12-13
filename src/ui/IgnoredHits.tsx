import { useStore } from '../state/useAnalysisStore';
import { RestoreAllIgnoresCommand, ToggleIgnoreCommand } from '../state/commands';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';
import { Disclosure } from './Disclosure';

export function IgnoredHits({ hidden }: { hidden: readonly Span[] }) {
  const store = useStore();
  if (hidden.length === 0) return null;
  return (
    <Disclosure className="ignored-hits" label={`무시한 지적 ${hidden.length}곳`}>
      <p className="muted">무시한 지적은 점수·등급·복사문·보고서에서 빠져 있습니다. 되살리면 다시 들어갑니다.</p>
      <ul>
        {hidden.map((span) => (
          <li key={spanKey(span)}>
            <span>
              {span.text} · {span.source === 'custom' ? `내 규칙 ${span.name}` : `${span.ruleId} ${span.name}`}
            </span>{' '}
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              aria-label={`${span.text} 되살리기`}
              onClick={() => store.history.run(new ToggleIgnoreCommand(store, spanKey(span)))}
            >
              되살리기
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn--secondary btn--sm" onClick={() => store.history.run(new RestoreAllIgnoresCommand(store))}>
        모두 되살리기
      </button>
    </Disclosure>
  );
}
