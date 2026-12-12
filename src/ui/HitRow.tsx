import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Span } from '../engine/types';
import { markId } from './markAnchor';
import { SentenceCopyButton } from './SentenceCopyButton';

export function levelTag(span: Span): string {
  if (span.severity) return `[${span.severity}]`;
  return span.tier === 'change' ? '[우선]' : '[조건부]';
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
        <button type="button" className="link" aria-controls={markId(span)} onClick={onJump}>
          문장 {sentence} · <b>{span.text}</b>
        </button>
      ) : (
        <span>
          문장 {sentence} · <b>{span.text}</b>
        </span>
      )}{' '}
      {span.source === 'custom' ? (
        <span className="rule-link">내 규칙 {span.name}</span>
      ) : (
        <Link className="rule-link" to={`/rules?rule=${encodeURIComponent(span.ruleId)}`} target="_blank" rel="noreferrer">
          {span.ruleId} {span.name}
        </Link>
      )}{' '}
      {levelTag(span)}
      <div className="rx">{span.prescription}</div>
      {span.keepWhen && <div className="keep">둘 때: {span.keepWhen}</div>}
      {sentenceText !== undefined && <SentenceCopyButton text={sentenceText} />}{' '}
      {action}
    </li>
  );
}
