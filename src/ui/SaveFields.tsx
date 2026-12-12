import { MAX_MEMO_LENGTH, MAX_TITLE_LENGTH } from '../history/checkModel';

interface SaveFieldsProps {
  idPrefix: string;
  titleLabel: string;
  memoLabel: string;
  titlePlaceholder: string;
  memoPlaceholder: string;
  title: string;
  memo: string;
  onTitle: (value: string) => void;
  onMemo: (value: string) => void;
}

export function SaveFields({
  idPrefix,
  titleLabel,
  memoLabel,
  titlePlaceholder,
  memoPlaceholder,
  title,
  memo,
  onTitle,
  onMemo,
}: SaveFieldsProps) {
  const titleId = `${idPrefix}-title`;
  const memoId = `${idPrefix}-memo`;
  return (
    <div className="save-fields">
      <label htmlFor={titleId}>{titleLabel}</label>
      <input
        id={titleId}
        value={title}
        placeholder={titlePlaceholder}
        onChange={(event) => onTitle(event.target.value)}
        aria-describedby={`${titleId}-count`}
      />
      <p id={`${titleId}-count`} className={`muted char-count${title.length > MAX_TITLE_LENGTH ? ' warn' : ''}`} aria-live="polite">
        제목 {title.length}자 / {MAX_TITLE_LENGTH}자
      </p>
      <label htmlFor={memoId}>{memoLabel}</label>
      <input
        id={memoId}
        value={memo}
        placeholder={memoPlaceholder}
        onChange={(event) => onMemo(event.target.value)}
        aria-describedby={`${memoId}-count`}
      />
      <p id={`${memoId}-count`} className={`muted char-count${memo.length > MAX_MEMO_LENGTH ? ' warn' : ''}`} aria-live="polite">
        메모 {memo.length}자 / {MAX_MEMO_LENGTH}자
      </p>
    </div>
  );
}
