import type { Comparison } from '../compare/compare';
import { comparisonSummary } from '../compare/compareSummary';
import './compare-summary.css';

export function CompareSummary({ comparison }: { comparison: Comparison }) {
  const rows = comparisonSummary(comparison);
  return (
    <table className="compare-summary" data-testid="compare-summary">
      <caption>전후 요약</caption>
      <thead>
        <tr>
          <th scope="col">항목</th>
          <th scope="col">원문</th>
          <th scope="col">고친 글</th>
          <th scope="col">변화</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            <td>{row.before}</td>
            <td>{row.after}</td>
            <td className={row.tone}>{row.change}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
