"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useWithdrawAccount } from "@/lib/client/hooks";
import { useToast } from "@/src/components/toast";

/**
 * 회원 탈퇴 영역
 *
 * 펼치기 → 안내 확인 체크 → 탈퇴 버튼 순서로 두 번 확인한다.
 */
export function WithdrawAccountSection() {
  const { showToast } = useToast();
  const { mutate: withdraw, isPending } = useWithdrawAccount();
  const [isOpen, setIsOpen] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);

  const handleWithdraw = () => {
    if (!isConfirmed || isPending) {
      return;
    }

    withdraw(undefined, {
      onSuccess: () => {
        showToast("회원 탈퇴가 완료되었습니다. 그동안 이용해 주셔서 감사합니다.", {
          type: "success",
        });
      },
      onError: (error) => {
        showToast(error.message || "회원 탈퇴에 실패했습니다", {
          type: "error",
        });
      },
    });
  };

  return (
    <section className="mt-8 bg-white rounded-xl border border-neutral-200 p-6 md:p-8">
      <h2 className="text-lg font-semibold text-text-primary">회원 탈퇴</h2>

      {!isOpen ? (
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-text-secondary">
            탈퇴하면 계정과 회원정보가 삭제되며 되돌릴 수 없습니다.
          </p>
          <Button
            type="button"
            intent="neutral"
            size="sm"
            onClick={() => setIsOpen(true)}
          >
            회원 탈퇴
          </Button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-text-secondary">
            <li>
              계정, 이름·전화번호·주소 등 회원정보, 장바구니가 즉시 삭제되며
              복구할 수 없습니다.
            </li>
            <li>
              구매한 디지털 상품을 더 이상 마이페이지에서 내려받을 수 없습니다.
            </li>
            <li>
              주문·결제 기록은 전자상거래법에 따라 5년간 보관한 뒤 파기합니다.
            </li>
            <li>
              입금 대기 중이거나 결제 후 배송이 끝나지 않은 주문이 있으면
              탈퇴할 수 없습니다. 상품을 받으신 뒤(또는 주문 취소 후) 탈퇴해
              주세요.
            </li>
          </ul>

          <label className="flex items-start gap-2 text-sm text-text-primary cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4"
              checked={isConfirmed}
              onChange={(event) => setIsConfirmed(event.target.checked)}
              disabled={isPending}
            />
            위 내용을 모두 확인했으며 탈퇴에 동의합니다.
          </label>

          <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
            <Button
              type="button"
              intent="secondary"
              size="md"
              onClick={() => {
                setIsOpen(false);
                setIsConfirmed(false);
              }}
              disabled={isPending}
            >
              취소
            </Button>
            <Button
              type="button"
              intent="danger"
              size="md"
              onClick={handleWithdraw}
              disabled={!isConfirmed || isPending}
            >
              {isPending ? "탈퇴 처리 중..." : "탈퇴하기"}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
