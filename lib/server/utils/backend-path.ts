/**
 * BFF가 백엔드로 넘기는 경로 검사.
 *
 * Next는 동적 세그먼트의 `%2F`·`%2E`를 디코딩해서 넘기므로
 * `segments.join('/')`나 `${id}`를 그대로 붙이면 `..`가 들어가고,
 * fetch(URL 파서)가 이를 정규화해 BFF에 없는 백엔드 경로에 닿는다.
 * 점 세그먼트, 역슬래시, 쿼리·조각 문자, 제어 문자, 두 번 인코딩된 구분자를 막는다.
 */
export function isSafeBackendPath(path: string): boolean {
  if (typeof path !== 'string' || !path.startsWith('/')) {
    return false;
  }

  // 역슬래시(URL 파서가 /로 취급), 쿼리·조각, 제어 문자
  if (/[\\?#\u0000-\u001f\u007f]/.test(path)) {
    return false;
  }

  for (const segment of path.split('/')) {
    let decoded = segment;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return false;
    }

    // URL 파서는 '%2e%2e'도 '..'로 본다
    if (decoded === '.' || decoded === '..') {
      return false;
    }

    // 두 번 인코딩된 경로 구분자(%252F, %255C 등)
    if (decoded !== segment && /[/\\]/.test(decoded)) {
      return false;
    }
  }

  return true;
}
