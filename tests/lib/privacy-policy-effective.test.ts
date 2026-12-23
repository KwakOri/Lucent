import { describe, expect, it } from 'vitest';
import { isPrivacyPolicy20261230InEffect } from '@/src/constants';

describe('isPrivacyPolicy20261230InEffect', () => {
  it('2026-12-29 23:59:59 KST에는 아직 시행 전', () => {
    expect(isPrivacyPolicy20261230InEffect(new Date('2026-12-29T23:59:59+09:00'))).toBe(false);
  });

  it('2026-12-30 00:00 KST부터 시행', () => {
    expect(isPrivacyPolicy20261230InEffect(new Date('2026-12-30T00:00:00+09:00'))).toBe(true);
    expect(isPrivacyPolicy20261230InEffect(new Date('2027-01-05T12:00:00+09:00'))).toBe(true);
  });
});
