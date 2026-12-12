import { normalizeEmail } from '../auth/emailAddress';

export const MAX_SHARE_MEMBERS = 10;

const EMAIL_SHAPE = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;

export class RuleShareError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RuleShareError';
  }
}

export function memberEmails(input: string, ownerEmail: string | null): string[] {
  const owner = ownerEmail === null ? null : normalizeEmail(ownerEmail);
  const seen = new Set<string>();
  const members: string[] = [];
  for (const part of input.split(',')) {
    const value = normalizeEmail(part);
    if (value === '') continue;
    if (!EMAIL_SHAPE.test(value)) throw new RuleShareError(`‘${value}’는 이메일 주소 형식이 아닙니다.`);
    if (owner !== null && value === owner) throw new RuleShareError('내 계정은 공유 대상에서 빼 주세요. 이 규칙은 이미 내 목록에 있습니다.');
    if (seen.has(value)) continue;
    seen.add(value);
    members.push(value);
  }
  if (members.length > MAX_SHARE_MEMBERS) throw new RuleShareError(`공유 대상은 ${MAX_SHARE_MEMBERS}명까지 정할 수 있습니다.`);
  return members;
}
