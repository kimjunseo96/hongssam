-- =====================================================================
-- 홍쌤 수학 · 앱 1차 개발용 추가 설정 (01_schema.sql 실행 후 실행)
--  1) 학생 계정 초대 (원장이 만든 초대 코드로 학생이 가입)
--  2) 원장 계정 지정 함수 (처음 한 번만, SQL 편집기에서 실행)
-- =====================================================================

-- 1) 초대 역할에 학생 추가
alter table public.invites drop constraint if exists invites_role_check;
alter table public.invites add constraint invites_role_check
  check (role in ('teacher', 'guardian', 'student'));

create or replace function public.create_student_invite(p_student_id uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare raw text := encode(gen_random_bytes(24), 'hex');
begin
  if not public.is_director() then raise exception '원장만 초대할 수 있습니다'; end if;
  if exists (select 1 from public.students where id = p_student_id and user_id is not null) then
    raise exception '이미 계정이 연결된 학생입니다';
  end if;
  insert into public.invites (token_hash, role, student_id, created_by)
  values (encode(digest(raw, 'sha256'), 'hex'), 'student', p_student_id, auth.uid());
  return raw;
end $$;
revoke execute on function public.create_student_invite(uuid) from public, anon;
grant execute on function public.create_student_invite(uuid) to authenticated;

-- accept_invite: 학생 초대도 처리하도록 다시 정의(보호자 처리는 그대로)
create or replace function public.accept_invite(raw_token text, p_display_name text, p_phone text,
                                                p_privacy_version text, p_under14_consent boolean)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare inv public.invites; s public.students; uid uuid := auth.uid();
begin
  if uid is null then raise exception '로그인이 필요합니다'; end if;
  select * into inv from public.invites
   where token_hash = encode(digest(raw_token, 'sha256'), 'hex')
     and used_at is null and expires_at > now()
   for update;
  if inv.id is null then raise exception '초대 링크가 만료되었거나 이미 사용되었습니다'; end if;

  insert into public.profiles (id, role, display_name, phone)
  values (uid, inv.role, p_display_name, p_phone)
  on conflict (id) do update set display_name = excluded.display_name, phone = excluded.phone
  where public.profiles.role = inv.role;
  if not exists (select 1 from public.profiles where id = uid and role = inv.role) then
    raise exception '이미 다른 역할로 가입된 계정입니다';
  end if;

  insert into public.consents (user_id, student_id, consent_type, version)
  values (uid, inv.student_id, 'privacy', p_privacy_version);

  if inv.role = 'guardian' then
    select * into s from public.students where id = inv.student_id;
    if s.birth_year is not null and extract(year from now())::int - s.birth_year < 15 then
      if not coalesce(p_under14_consent, false) then
        raise exception '만 14세 미만 자녀는 법정대리인 동의가 필요합니다';
      end if;
      insert into public.consents (user_id, student_id, consent_type, version)
      values (uid, inv.student_id, 'guardian_for_under14', p_privacy_version);
    end if;
    insert into public.guardian_links (guardian_id, student_id, relation)
    values (uid, inv.student_id, inv.relation)
    on conflict (guardian_id, student_id) do update set active = true;
  elsif inv.role = 'student' then
    update public.students set user_id = uid where id = inv.student_id and user_id is null;
    if not found then raise exception '이미 계정이 연결된 학생입니다'; end if;
  end if;

  update public.invites set used_at = now(), used_by = uid where id = inv.id;
  insert into public.audit_logs (actor_id, action, table_name, row_id)
  values (uid, 'invite_accepted', 'invites', inv.id::text);
end $$;
revoke execute on function public.accept_invite(text, text, text, text, boolean) from public, anon;
grant execute on function public.accept_invite(text, text, text, text, boolean) to authenticated;

-- 2) 원장 계정 지정: Supabase SQL 편집기(관리자 권한)에서만 실행된다.
--    로그인 사용자·익명 사용자는 실행할 수 없다.
create or replace function public.setup_director(p_email text, p_name text) returns text
language plpgsql security definer set search_path = public, auth, extensions as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is null then raise exception '해당 이메일의 사용자가 없습니다. 먼저 Authentication에서 사용자를 만드세요'; end if;
  insert into public.profiles (id, role, display_name) values (uid, 'director', p_name)
  on conflict (id) do update set role = 'director', display_name = excluded.display_name, is_active = true;
  return '원장 계정 지정 완료: ' || p_email;
end $$;
revoke execute on function public.setup_director(text, text) from public, anon, authenticated;
