/**
 * 애플리케이션 상수
 */

/**
 * 배송비 (원)
 * - 실물 굿즈 또는 실물 굿즈가 포함된 번들 상품에 적용
 */
export const SHIPPING_FEE = 3500;

/**
 * 주문 및 주문 아이템 상태 관련 상수
 */
export {
  ORDER_STATUS_CONFIG,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_COLORS,
  ITEM_STATUS_CONFIG,
  ITEM_STATUS_LABELS,
  ITEM_STATUS_COLORS,
  PRODUCT_TYPE_LABELS,
  normalizeItemStatus,
} from './order-status';

/**
 * 2026-12-30 개인정보처리방침 시행 시각 (KST 0시)
 * - 이 시각부터 새 처리방침이 기본으로 보이고 회원 탈퇴 기능이 열린다.
 * - 처리방침 변경은 시행 7일 전 공지(제9조)라서 공지일(12/23) + 7일로 정함.
 */
export const PRIVACY_POLICY_20261230_EFFECTIVE_AT = new Date(
  '2026-12-30T00:00:00+09:00',
);

export function isPrivacyPolicy20261230InEffect(now: Date = new Date()) {
  return now.getTime() >= PRIVACY_POLICY_20261230_EFFECTIVE_AT.getTime();
}
