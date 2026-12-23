-- WN-505: 회원 탈퇴 + 보관기간 지난 개인정보 자동 파기
--
-- 1) 탈퇴(auth.users 삭제) 때 주문·쿠폰 사용 기록은 남기되 회원 연결만 끊는다.
--    (전자상거래법: 계약·결제·공급 기록 5년 보관)
-- 2) 회원과 연결이 끊긴 주문(탈퇴 회원·비회원)의 개인정보는 주문일로부터 5년이 지나면 지운다.
-- 3) 서비스 로그의 접속 정보(IP·브라우저)는 3개월, 로그 자체는 1년, 만료된 가입 인증 기록은 1일 뒤 지운다.
-- 4) pg_cron으로 매일 04:00 KST(19:00 UTC)에 실행한다.

-- 1) 탈퇴 시 주문·쿠폰 사용 기록의 회원 연결만 끊기
alter table public.orders alter column user_id drop not null;
alter table public.orders drop constraint orders_user_id_fkey;
alter table public.orders
  add constraint orders_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete set null;

alter table public.v2_coupon_redemptions alter column user_id drop not null;
alter table public.v2_coupon_redemptions drop constraint v2_coupon_redemptions_user_id_fkey;
alter table public.v2_coupon_redemptions
  add constraint v2_coupon_redemptions_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete set null;

-- 2)~3) 파기 함수
create or replace function public.purge_expired_personal_data()
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $$
declare
  order_cutoff timestamptz := now() - interval '5 years';
  log_cutoff timestamptz := now() - interval '1 year';
  access_cutoff timestamptz := now() - interval '3 months';
  n_legacy int := 0;
  n_v2 int := 0;
  n_logs int := 0;
  n_access int := 0;
  n_verifications int := 0;
begin
  -- 구 주문: 회원 연결 없음 + 5년 경과
  update public.orders
     set buyer_name = null,
         buyer_email = null,
         buyer_phone = null,
         shipping_name = null,
         shipping_phone = null,
         shipping_main_address = null,
         shipping_detail_address = null,
         shipping_memo = null
   where user_id is null
     and created_at < order_cutoff
     and (buyer_name is not null or buyer_email is not null or buyer_phone is not null
          or shipping_name is not null or shipping_phone is not null
          or shipping_main_address is not null or shipping_detail_address is not null
          or shipping_memo is not null);
  get diagnostics n_legacy = row_count;

  update public.shipments s
     set recipient_name = '',
         recipient_phone = '',
         recipient_address = '',
         delivery_memo = null
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
   where s.order_item_id = oi.id
     and o.user_id is null
     and o.created_at < order_cutoff
     and s.recipient_name <> '';

  -- v2 주문: 회원 연결 없음 + 5년 경과
  with expired as (
    select id from public.v2_orders
     where profile_id is null
       and placed_at < order_cutoff
       and (customer_snapshot <> '{}'::jsonb
            or guest_email_snapshot is not null
            or shipping_address_snapshot is not null
            or billing_address_snapshot is not null)
  ), upd as (
    update public.v2_orders o
       set customer_snapshot = '{}'::jsonb,
           guest_email_snapshot = null,
           shipping_address_snapshot = null,
           billing_address_snapshot = null
      from expired e
     where o.id = e.id
    returning o.id
  )
  select count(*) into n_v2 from upd;

  update public.v2_fulfillment_groups g
     set shipping_address_snapshot = null
    from public.v2_orders o
   where g.order_id = o.id
     and o.profile_id is null
     and o.placed_at < order_cutoff
     and g.shipping_address_snapshot is not null;

  update public.v2_admin_shipping_batch_orders b
     set recipient_name = null,
         recipient_phone = null,
         shipping_address_snapshot = null
    from public.v2_orders o
   where b.order_id = o.id
     and o.profile_id is null
     and o.placed_at < order_cutoff
     and (b.recipient_name is not null or b.recipient_phone is not null
          or b.shipping_address_snapshot is not null);

  update public.v2_order_notifications n
     set recipient_phone = null
    from public.v2_orders o
   where n.order_id = o.id
     and o.profile_id is null
     and o.placed_at < order_cutoff
     and n.recipient_phone is not null;

  -- 접속 기록(IP·브라우저) 3개월
  update public.logs
     set ip_address = null,
         user_agent = null
   where created_at < access_cutoff
     and (ip_address is not null or user_agent is not null);
  get diagnostics n_access = row_count;

  -- 서비스 로그 1년
  delete from public.logs where created_at < log_cutoff;
  get diagnostics n_logs = row_count;

  -- 만료된 가입·재설정 인증 기록
  delete from public.email_verifications where expires_at < now() - interval '1 day';
  get diagnostics n_verifications = row_count;

  return jsonb_build_object(
    'legacy_orders', n_legacy,
    'v2_orders', n_v2,
    'log_access_info', n_access,
    'logs', n_logs,
    'email_verifications', n_verifications
  );
end;
$$;

revoke all on function public.purge_expired_personal_data() from public, anon, authenticated;

-- 4) 매일 실행
create extension if not exists pg_cron;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'purge-expired-personal-data') then
    perform cron.unschedule('purge-expired-personal-data');
  end if;
  perform cron.schedule(
    'purge-expired-personal-data',
    '0 19 * * *',
    'select public.purge_expired_personal_data()'
  );
end;
$$;
