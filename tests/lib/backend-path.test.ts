/**
 * BFF 경로 조작 방지 (WN-506)
 * 감사에서 `/api/v2/shop/..%2F..%2Fnotifications%2Fkakao%2Falimtalk`로
 * BFF에 없는 백엔드 경로에 닿은 문제.
 */

import { describe, expect, it } from 'vitest';
import { isSafeBackendPath } from '@/lib/server/utils/backend-path';

describe('isSafeBackendPath', () => {
  it.each([
    '/api/v2/shop/campaigns',
    '/api/v2/checkout/cart',
    '/api/v2/checkout/me/digital-entitlements/76fad096-7ffe-4fb0-a9d0-ac97f8e0b377/download',
    '/api/profiles/me',
    '/api/v2/shop/projects/%ED%95%9C%EA%B8%80',
    '/api/v2/shop/projects/한글-슬러그',
    '/api/v2/shop/files/a.b.c',
  ])('허용: %s', (path) => {
    expect(isSafeBackendPath(path)).toBe(true);
  });

  it.each([
    // Next가 ..%2F를 디코딩해 넘긴 모양
    '/api/v2/shop/../../notifications/kakao/alimtalk',
    '/api/v2/shop/../../auth/session',
    '/api/profiles/../auth/session',
    '/api/v2/shop/./campaigns',
    '/api/v2/shop/..',
    // 두 번 인코딩
    '/api/v2/shop/%2e%2e/%2E%2E/auth/session',
    '/api/v2/shop/.%2e/x',
    '/api/v2/shop/a%2Fb',
    '/api/v2/shop/a%5Cb',
    // 역슬래시·쿼리·조각·제어 문자
    '/api/v2/shop/..\\..\\auth',
    '/api/v2/shop/x?admin=1',
    '/api/v2/shop/x#y',
    '/api/v2/shop/x\n',
    // 잘못된 인코딩, 상대 경로
    '/api/v2/shop/%E0%A4%A',
    'api/v2/shop/x',
  ])('차단: %s', (path) => {
    expect(isSafeBackendPath(path)).toBe(false);
  });
});
