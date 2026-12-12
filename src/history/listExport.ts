import { type CheckSummary, formatDay } from './checkModel';

const cell = (text: string): string => text.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');

export function markdownList(records: readonly CheckSummary[], generatedAt: number = Date.now()): string {
  const lines = ['# 내 검사 기록', '', `- 기록 ${records.length}개 · ${formatDay(generatedAt)} 기준`, ''];
  if (records.length === 0) {
    lines.push('저장한 기록이 없습니다.');
    return lines.join('\n');
  }
  lines.push('| 제목 | 장르 | 점수 | 등급 | 걸린 곳 | 저장일 | 메모 |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const record of records) {
    lines.push(
      `| ${cell(record.title)} | ${record.genre} | ${record.score} | ${record.grade} | ${record.hitCount} | ${formatDay(record.createdAt)} | ${cell(record.memo)} |`,
    );
  }
  return lines.join('\n');
}
