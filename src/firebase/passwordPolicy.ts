export const MIN_PASSWORD_LENGTH = 6;

export function passwordField(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function passwordLengthOf(password: string): number {
  return [...passwordField(password)].length;
}
