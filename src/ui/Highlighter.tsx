import type { AnalysisResult } from '../engine/pipeline';
import type { Span } from '../engine/types';
import { spanKey } from '../prompt/promptBuilder';

function level(span: Span): string {
  if (span.source === 'lexicon') return span.tier === 'change' ? 's2' : 's3';
  return span.severity?.toLowerCase() ?? 's3';
}

/** 문장마다 걸린 구간을 심각도별 색으로 칠한다. 겹치는 구간은 먼저 시작한 것을 쓴다. */
export function Highlighter({ result, ignored }: { result: AnalysisResult; ignored: ReadonlySet<string> }) {
  return (
    <div className="highlight">
      {result.doc.paragraphs.map((p) => (
        <p key={p.start}>
          {p.sentences.map((s) => {
            const parts: JSX.Element[] = [];
            let cursor = s.start;
            for (const span of s.spans()) {
              if (ignored.has(spanKey(span)) || span.start < cursor) continue;
              if (span.start > cursor) parts.push(<span key={cursor}>{result.text.slice(cursor, span.start)}</span>);
              const end = Math.min(span.end, s.end);
              parts.push(
                <mark key={span.start} className={level(span)} title={`${span.ruleId} ${span.name}`}>
                  {result.text.slice(span.start, end)}
                  <span className="sr-only"> ({span.ruleId} {span.name})</span>
                </mark>,
              );
              cursor = end;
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
