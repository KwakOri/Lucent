-- WN-503: 공개(anon) 키로 public 표·뷰·함수에 접근하던 것을 막는다.
-- 모든 데이터 접근은 backend(service_role)만 한다. service_role은 RLS를 무시하므로 영향 없음.
-- 프론트의 공개 키는 Supabase Auth(로그인/세션)에만 쓰이고 표를 직접 읽지 않는다.

BEGIN;

-- 1) 모든 public 표에 RLS 켜기 (정책 없음 = anon/authenticated는 행 0개)
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT c.relname
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.relname);
  END LOOP;
END $$;

-- 2) anon/authenticated 권한 회수 (뷰는 RLS를 우회하므로 권한 회수가 필요)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- 3) 앞으로 만드는 객체도 기본으로 열리지 않게
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;

COMMIT;
