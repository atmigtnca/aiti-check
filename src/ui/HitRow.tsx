import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Span } from '../engine/types';
import { markId } from './markAnchor';
import { SentenceCopyButton } from './SentenceCopyButton';
import { LEVEL_LABELS, highlightLevel, plainPrescription } from './spanLevel';

export function levelTag(span: Span): string {
  const level = highlightLevel(span);
  return LEVEL_LABELS.find((entry) => entry.level === level)?.label ?? '';
}

export function HitRow({
  sentence,
  span,
  anchorId,
  ignored = false,
  action,
  onJump,
  sentenceText,
}: {
  sentence: number;
  span: Span;
  anchorId?: string;
  ignored?: boolean;
  action?: ReactNode;
  onJump?: () => void;
  sentenceText?: string;
}) {
  return (
    <li id={anchorId} tabIndex={anchorId ? -1 : undefined} className={ignored ? 'ignored' : ''}>
      {onJump ? (
        <button type="button" className="hit-jump" aria-controls={markId(span)} onClick={onJump}>
          문장 {sentence} · {span.text}
        </button>
      ) : (
        <p className="hit-jump">
          문장 {sentence} · {span.text}
        </p>
      )}
      <p className="hit-meta">
        {span.source === 'custom' ? (
          <span className="rule-ref">내 규칙 {span.name}</span>
        ) : (
          <Link className="rule-ref" to={`/rules?rule=${encodeURIComponent(span.ruleId)}`} target="_blank" rel="noreferrer">
            {span.name}
          </Link>
        )}
        <span className="hit-level">{levelTag(span)}</span>
      </p>
      <div className="rx">{plainPrescription(span.prescription)}</div>
      {span.keepWhen && <div className="keep">둘 때: {span.keepWhen}</div>}
      <div className="hit-actions">
        {sentenceText !== undefined && <SentenceCopyButton text={sentenceText} />}
        {action}
      </div>
    </li>
  );
}
