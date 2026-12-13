export function scoreText(value: number): string {
  return String(Math.round(value * 10) / 10);
}
