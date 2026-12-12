import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';
import { hitSegments } from './hitLayout';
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
  const anchored = new Set<string>();
  return (
    <div className={pickable ? 'highlight pickable' : 'highlight'}>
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
                  className={level(segment.span)}
                  title={rules}
                  onClick={pickable ? () => pick(segment.span) : undefined}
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
