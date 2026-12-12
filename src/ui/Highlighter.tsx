import { useMemo, useState } from 'react';
import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';
import { hitSegments, orderedHitSpans } from './hitLayout';
import { flashOnce, hitId, markId } from './markAnchor';

function level(span: Span): string {
  if (span.source === 'lexicon') return span.tier === 'change' ? 's2' : 's3';
  return span.severity?.toLowerCase() ?? 's3';
}

function pick(span: Span): void {
  const item = document.getElementById(hitId(span));
  if (!item) return;
  flashOnce(item);
  item.focus({ preventScroll: true });
  item.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

export function Highlighter({
  result,
  ignored,
  pickable = true,
}: {
  result: AnalysisResult;
  ignored: ReadonlySet<string>;
  pickable?: boolean;
}) {
  const ordered = useMemo(() => orderedHitSpans(result.spans, ignored), [result, ignored]);
  const [currentKey, setCurrentKey] = useState<string | null>(null);
  const currentIndex = ordered.findIndex((span) => spanKey(span) === currentKey);
  const anchored = new Set<string>();
  const go = (target: number): void => {
    if (ordered.length === 0) return;
    const span = ordered[((target % ordered.length) + ordered.length) % ordered.length];
    setCurrentKey(spanKey(span));
    const mark = document.getElementById(markId(span));
    if (!mark) return;
    flashOnce(mark);
    mark.focus({ preventScroll: true });
    mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  return (
    <div className={pickable ? 'highlight pickable' : 'highlight'}>
      {pickable && ordered.length > 0 && (
        <div className="row hit-nav" data-testid="hit-nav">
          <button type="button" onClick={() => go(currentIndex < 0 ? ordered.length - 1 : currentIndex - 1)}>
            이전 지적
          </button>
          <button type="button" onClick={() => go(currentIndex + 1)}>
            다음 지적
          </button>
          <p className="muted" aria-live="polite">
            {currentIndex < 0 ? `지적 ${ordered.length}곳` : `지적 ${currentIndex + 1}/${ordered.length}`}
          </p>
        </div>
      )}
      {result.doc.paragraphs.map((p) => (
        <p key={p.start}>
          {p.sentences.map((s) => {
            const parts: JSX.Element[] = [];
            let cursor = s.start;
            const visible = s.spans().filter((span) => !ignored.has(spanKey(span)));
            for (const segment of hitSegments(visible, s.start, s.end)) {
              if (segment.start > cursor) parts.push(<span key={cursor}>{result.text.slice(cursor, segment.start)}</span>);
              const key = spanKey(segment.span);
              const id = anchored.has(key) ? undefined : markId(segment.span);
              anchored.add(key);
              const rules = segment.covers.map((span) => `${span.ruleId} ${span.name}`).join(', ');
              parts.push(
                <mark
                  key={segment.start}
                  id={id}
                  tabIndex={pickable ? -1 : undefined}
                  className={level(segment.span)}
                  title={rules}
                  onClick={
                    pickable
                      ? () => {
                          setCurrentKey(key);
                          pick(segment.span);
                        }
                      : undefined
                  }
                >
                  {result.text.slice(segment.start, segment.end)}
                  <span className="sr-only"> ({rules})</span>
                </mark>,
              );
              cursor = Math.max(cursor, segment.end);
            }
            if (cursor < s.end) parts.push(<span key={cursor}>{result.text.slice(cursor, s.end)}</span>);
            return (
              <span key={s.index} id={`sentence-${s.index}`} className="sentence">
                <sup>{s.index}</sup>
                {parts}{' '}
              </span>
            );
          })}
        </p>
      ))}
    </div>
  );
}
