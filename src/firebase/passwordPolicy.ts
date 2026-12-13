export const MIN_PASSWORD_LENGTH = 6;

export function passwordLengthOf(password: string): number {
  return [...password].length;
}
