const LEGEND = [
  { level: 's1', label: '무거운 패턴 위반' },
  { level: 's2', label: '우선 어휘·중간 패턴' },
  { level: 's3', label: '조건부 어휘·가벼운 패턴' },
] as const;

export function HighlightLegend() {
  return (
    <ul className="legend" aria-label="형광펜 뜻">
      {LEGEND.map((entry) => (
        <li key={entry.level}>
          <span className={`swatch ${entry.level}`} aria-hidden="true" />
          {entry.label}
        </li>
      ))}
    </ul>
  );
}
