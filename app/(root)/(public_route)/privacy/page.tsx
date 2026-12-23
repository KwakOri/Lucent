import Link from 'next/link';
import { isPrivacyPolicy20261230InEffect } from '@/constants';
import { PrivacyPolicy20250101 } from './PrivacyPolicy20250101';
import { PrivacyPolicy20261230 } from './PrivacyPolicy20261230';

// 시행일이 지나면 빌드 없이 새 방침으로 바뀌어야 하므로 요청마다 그린다.
export const dynamic = 'force-dynamic';

const NEW_VERSION = '2026-12-30';
const OLD_VERSION = '2025-01-01';

function VersionNotice({
  text,
  linkLabel,
  href,
}: {
  text: string;
  linkLabel: string;
  href: string;
}) {
  return (
    <div className="mb-8 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm text-text-secondary">
      <p>{text}</p>
      <Link href={href} className="mt-1 inline-block font-medium text-text-primary underline">
        {linkLabel}
      </Link>
    </div>
  );
}

export default async function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ version?: string }>;
}) {
  const { version } = await searchParams;
  const inEffect = isPrivacyPolicy20261230InEffect();

  if (inEffect) {
    if (version === OLD_VERSION) {
      return (
        <PrivacyPolicy20250101
          notice={
            <VersionNotice
              text="이전 개인정보처리방침입니다. 2026년 12월 30일부터는 변경된 방침이 적용됩니다."
              linkLabel="현재 개인정보처리방침 보기"
              href="/privacy"
            />
          }
        />
      );
    }
    return (
      <PrivacyPolicy20261230
        notice={
          <VersionNotice
            text="2026년 12월 30일에 개인정보처리방침이 변경되었습니다."
            linkLabel="이전 개인정보처리방침(2025년 1월 1일 시행) 보기"
            href={`/privacy?version=${OLD_VERSION}`}
          />
        }
      />
    );
  }

  if (version === NEW_VERSION) {
    return (
      <PrivacyPolicy20261230
        notice={
          <VersionNotice
            text="2026년 12월 30일부터 시행되는 변경 개인정보처리방침입니다. 그 전까지는 현재 방침이 적용됩니다."
            linkLabel="현재 개인정보처리방침 보기"
            href="/privacy"
          />
        }
      />
    );
  }
  return (
    <PrivacyPolicy20250101
      notice={
        <VersionNotice
          text="개인정보처리방침이 2026년 12월 30일부터 변경됩니다."
          linkLabel="변경되는 개인정보처리방침 보기"
          href={`/privacy?version=${NEW_VERSION}`}
        />
      }
    />
  );
}
