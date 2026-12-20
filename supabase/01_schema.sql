-- =====================================================================
-- 홍쌤 수학 통합교육관리 웹사이트
-- 데이터베이스 스키마 + 행 단위 보안(RLS) 초안  (Supabase / PostgreSQL)
-- 작성: 2026-12-04  · 상태: 초안(1차 개발 전 검토용)
--
-- 원칙
--  1) 아무나 가입할 수 없다. 원장이 초대한 사람만 역할을 받는다.
--  2) 누가 무엇을 볼 수 있는지는 화면이 아니라 DB(RLS)가 막는다.
--  3) 재원 중에는 기록을 지우지 않고 쌓는다. 퇴원하면 학습관리 정보와 보호자 연락처는
--     퇴원 후 5일 안에 파기하고, 법정 장부(수강생 대장)만 따로 떼어 3년 보관한다.
--  4) 학생·학부모에게는 '공개용' 기록만, 내부 메모·상담기록은 직원만.
--  5) 월간 보고서는 학생 한 명씩 따로 관리하며, 원장이 승인·발송한 것만
--     그 학생 본인과 연결된 보호자에게만 보인다.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. 사람과 역할
-- ---------------------------------------------------------------------
create type public.user_role as enum ('director', 'teacher', 'student', 'guardian');

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  role          public.user_role not null,
  display_name  text not null,
  phone         text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

create table public.students (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid unique references public.profiles (id) on delete set null, -- 학생 계정(없어도 됨)
  name          text not null,
  school        text,
  grade_label   text not null,               -- 예: 초4, 중2, 고1
  school_level  text not null check (school_level in ('elementary', 'middle', 'high')),
  status        text not null default 'active' check (status in ('active', 'paused', 'left')),
  enrolled_on   date not null default current_date,
  left_on       date,
  birth_year    int,                          -- 만 14세 미만 판단용(생년월일 전체는 대장에만)
  purge_after   date,                         -- 퇴원 시 '퇴원일 + 5일'로 설정, 이 날 학습정보 파기
  created_at    timestamptz not null default now()
);

create table public.guardian_links (
  guardian_id   uuid not null references public.profiles (id) on delete cascade,
  student_id    uuid not null references public.students (id) on delete cascade,
  relation      text,                         -- 어머니, 아버지 등
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  primary key (guardian_id, student_id)
);

-- 수강생 대장(학원법상 장부): 일반 학습정보와 분리해 저장하고 원장만 열람.
-- 퇴원 후에도 법정 보존기간(3년)만 보관한 뒤 파기한다.
create table public.student_registry (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid unique references public.students (id) on delete set null, -- 파기 후에는 끊김
  name          text not null,
  birth_date    date,
  address       text,
  phone         text,
  school        text,
  grade_label   text,
  course_note   text,                         -- 교습과정·과목
  enrolled_on   date not null,
  left_on       date,
  retain_until  date,                         -- 퇴원일 + 3년 (이 날이 지나면 파기)
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. 반과 교육과정
-- ---------------------------------------------------------------------
create table public.subjects (
  id            serial primary key,
  name          text not null,               -- 수학, 과학
  school_level  text not null check (school_level in ('elementary', 'middle', 'high')),
  course_name   text                          -- 예: 공통수학1, 통합과학1, 중2-1
);

create table public.units (
  id            serial primary key,
  subject_id    int not null references public.subjects (id) on delete cascade,
  title         text not null,
  sort_order    int not null default 0
);

create table public.classes (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,               -- 예: 중2 수학 A반, 개별진도-월수금
  class_type    text not null check (class_type in ('group', 'individual')),
  subject_id    int references public.subjects (id),
  teacher_id    uuid references public.profiles (id),
  schedule_note text,
  is_active     boolean not null default true
);

create table public.class_members (
  class_id      uuid not null references public.classes (id) on delete cascade,
  student_id    uuid not null references public.students (id) on delete cascade,
  joined_on     date not null default current_date,
  left_on       date,
  primary key (class_id, student_id)
);

-- ---------------------------------------------------------------------
-- 3. 수업 기록
-- ---------------------------------------------------------------------
create table public.lessons (
  id            uuid primary key default gen_random_uuid(),
  class_id      uuid not null references public.classes (id) on delete cascade,
  lesson_date   date not null,
  created_by    uuid references public.profiles (id),
  created_at    timestamptz not null default now()
);

-- 학생·학부모가 볼 수 있는 공개용 기록
create table public.lesson_records (
  id            uuid primary key default gen_random_uuid(),
  lesson_id     uuid not null references public.lessons (id) on delete cascade,
  student_id    uuid not null references public.students (id) on delete cascade,
  attendance    text check (attendance in ('present', 'late', 'absent', 'makeup')),
  unit_id       int references public.units (id),          -- 학생별 진도(개별 진도 지원)
  textbook_pages text,
  homework_status text check (homework_status in ('done', 'partial', 'missing', 'none')),
  attitude      smallint check (attitude between 1 and 3),
  public_note   text,                                       -- 학부모에게 보이는 한 줄 피드백
  unique (lesson_id, student_id)
);

-- 직원만 보는 내부 메모(학생·학부모에게 절대 안 보임)
create table public.staff_notes (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.students (id) on delete cascade,
  note_type     text not null check (note_type in ('lesson', 'counseling', 'other')),
  body          text not null,
  created_by    uuid references public.profiles (id),
  created_at    timestamptz not null default now()
);

create table public.assignments (
  id            uuid primary key default gen_random_uuid(),
  class_id      uuid not null references public.classes (id) on delete cascade,
  title         text not null,
  due_date      date,
  created_at    timestamptz not null default now()
);

create table public.assignment_status (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id    uuid not null references public.students (id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending', 'done', 'partial', 'missing')),
  checked_at    timestamptz,
  primary key (assignment_id, student_id)
);

-- ---------------------------------------------------------------------
-- 4. 평가와 성취도
-- ---------------------------------------------------------------------
create table public.assessments (
  id            uuid primary key default gen_random_uuid(),
  class_id      uuid references public.classes (id) on delete set null,
  kind          text not null check (kind in ('diagnostic', 'unit', 'academy', 'school_exam', 'mock_exam')),
  title         text not null,
  taken_on      date not null,
  max_score     numeric not null default 100,
  created_by    uuid references public.profiles (id)
);

create table public.scores (
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  student_id    uuid not null references public.students (id) on delete cascade,
  score         numeric,
  grade_label   text,                          -- 등급·성취도(A~E, 1~5등급 등)
  cause_note    text,                          -- 점수 변화 원인(공개용)
  primary key (assessment_id, student_id)
);

create table public.error_tags (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.students (id) on delete cascade,
  assessment_id uuid references public.assessments (id) on delete set null,
  unit_id       int references public.units (id),
  tag           text not null,                 -- 개념 부족, 계산 실수 … (원장이 목록 관리)
  created_at    timestamptz not null default now()
);

create table public.unit_mastery (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.students (id) on delete cascade,
  unit_id       int not null references public.units (id),
  level         smallint not null check (level between 1 and 3),   -- 하·중·상
  recorded_on   date not null default current_date
);

-- ---------------------------------------------------------------------
-- 5. 월간 보고서 (작성 → 검토·승인 → 발송)
-- ---------------------------------------------------------------------
create table public.monthly_reports (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.students (id) on delete cascade,
  report_month  date not null,                 -- 해당 월 1일
  status        text not null default 'draft' check (status in ('draft', 'sent')),
  auto_summary  jsonb,                         -- 시스템이 기록에서 모은 숫자
  strengths     text,
  improvements  text,
  overall       text,
  next_plan     text,
  sent_snapshot jsonb,                         -- 승인 순간의 내용을 그대로 보관
  approved_by   uuid references public.profiles (id),
  sent_at       timestamptz,
  version       int not null default 1,        -- 정정본이면 2, 3 …
  created_at    timestamptz not null default now(),
  unique (student_id, report_month, version)
);

-- ---------------------------------------------------------------------
-- 6. 자료·공지·상담
-- ---------------------------------------------------------------------
create table public.materials (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  kind          text not null,                 -- 개념정리, 학습지, 해설, 시험지, 링크 …
  storage_path  text,                          -- Supabase Storage 경로(비공개 버킷)
  link_url      text,
  source_note   text not null,                 -- 출처·저작권(필수)
  unit_id       int references public.units (id),
  audience      text not null default 'staff' check (audience in ('staff', 'class', 'student', 'level', 'all_students')),
  audience_class_id   uuid references public.classes (id) on delete cascade,
  audience_student_id uuid references public.students (id) on delete cascade,
  audience_level      text check (audience_level in ('elementary', 'middle', 'high')),
  visible_from  timestamptz not null default now(),
  created_by    uuid references public.profiles (id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.announcements (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  body          text not null,
  is_public     boolean not null default false, -- 홈페이지(로그인 없이)에도 노출
  audience      text not null default 'all' check (audience in ('all', 'level', 'class')),
  audience_level text,
  audience_class_id uuid references public.classes (id) on delete cascade,
  published_at  timestamptz not null default now(),
  created_by    uuid references public.profiles (id)
);

-- 홈페이지 상담 신청(로그인 없이 작성, 원장만 열람)
create table public.inquiries (
  id            uuid primary key default gen_random_uuid(),
  student_name  text not null,
  grade_label   text not null,
  school        text,
  guardian_phone text not null,
  current_progress text,
  consent_privacy boolean not null check (consent_privacy),
  status        text not null default 'new' check (status in ('new', 'contacted', 'enrolled', 'closed')),
  created_at    timestamptz not null default now()
);

-- 재원생 학부모의 상담 신청
create table public.counseling_requests (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.students (id) on delete cascade,
  requested_by  uuid not null references public.profiles (id),
  preferred_date date,
  topic         text not null,
  status        text not null default 'requested' check (status in ('requested', 'scheduled', 'done', 'cancelled')),
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 7. 초대·동의·접근 기록
-- ---------------------------------------------------------------------
create table public.invites (
  id            uuid primary key default gen_random_uuid(),
  token_hash    text not null unique,          -- 원문 토큰은 저장하지 않음
  role          public.user_role not null check (role in ('teacher', 'guardian')),
  student_id    uuid references public.students (id) on delete cascade,
  relation      text,
  expires_at    timestamptz not null default now() + interval '7 days',
  used_at       timestamptz,
  used_by       uuid references public.profiles (id),
  created_by    uuid references public.profiles (id),
  created_at    timestamptz not null default now()
);

create table public.consents (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.profiles (id) on delete set null,
  student_id    uuid references public.students (id) on delete set null,
  registry_id   uuid references public.student_registry (id) on delete cascade, -- 대장과 함께 보관·파기
  consent_type  text not null check (consent_type in ('privacy', 'guardian_for_under14', 'notification', 'photo_class', 'photo_promo')),
  version       text not null,                 -- 동의서 문구 버전
  agreed_at     timestamptz not null default now()
);

create table public.audit_logs (
  id            bigserial primary key,
  actor_id      uuid,
  action        text not null,
  table_name    text not null,
  row_id        text,
  detail        jsonb,
  created_at    timestamptz not null default now()
);

-- =====================================================================
-- 8. 권한 판단 함수 (RLS에서 사용)
--    security definer: 함수 안에서는 RLS를 건너뛰고 판단만 한다.
-- =====================================================================
create or replace function public.my_role() returns public.user_role
language sql stable security definer set search_path = public, extensions as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create or replace function public.is_director() returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(public.my_role() = 'director', false)
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(public.my_role() in ('director', 'teacher'), false)
$$;

-- 직원이 이 학생을 볼 수 있나: 원장은 전부, 강사는 담당 반 학생만
create or replace function public.staff_can_see_student(sid uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select public.is_director()
      or (public.my_role() = 'teacher' and exists (
            select 1 from public.class_members cm
            join public.classes c on c.id = cm.class_id
            where cm.student_id = sid and cm.left_on is null and c.teacher_id = auth.uid()))
$$;

create or replace function public.is_guardian_of(sid uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(public.my_role() = 'guardian', false) and exists (
    select 1 from public.guardian_links g
    join public.students s on s.id = g.student_id
    where g.guardian_id = auth.uid() and g.student_id = sid and g.active
      and s.status <> 'left')   -- 퇴원 중에는 가족 화면에서 숨김(데이터와 연결은 그대로)
$$;

create or replace function public.is_self_student(sid uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(public.my_role() = 'student', false) and exists (
    select 1 from public.students s where s.id = sid and s.user_id = auth.uid() and s.status <> 'left')
$$;

-- 학생·학부모·직원 누구든 이 학생의 '공개용' 정보를 볼 수 있나
create or replace function public.can_view_student(sid uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select public.staff_can_see_student(sid) or public.is_guardian_of(sid) or public.is_self_student(sid)
$$;

create or replace function public.staff_can_manage_class(cid uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select public.is_director()
      or (public.my_role() = 'teacher' and exists (
            select 1 from public.classes c where c.id = cid and c.teacher_id = auth.uid()))
$$;

-- 내가(학생/학부모) 이 반에 속한 학생과 연결되어 있나
create or replace function public.linked_to_class(cid uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (
    select 1 from public.class_members cm
    where cm.class_id = cid and cm.left_on is null
      and (public.is_guardian_of(cm.student_id) or public.is_self_student(cm.student_id)))
$$;

-- 반 평균: 응시자 5명 이상일 때만 숫자를 돌려준다
create or replace function public.class_average(aid uuid) returns numeric
language plpgsql stable security definer set search_path = public, extensions as $$
declare n int; avg_score numeric;
begin
  -- 이 시험을 본 학생 중 내가 볼 수 있는 학생이 있어야 한다
  if not exists (select 1 from public.scores s where s.assessment_id = aid and public.can_view_student(s.student_id)) then
    return null;
  end if;
  select count(*), avg(score) into n, avg_score from public.scores where assessment_id = aid and score is not null;
  if n < 5 and not public.is_staff() then
    return null;
  end if;
  return round(avg_score, 1);
end $$;

-- =====================================================================
-- 9. RLS 켜기 + 정책
-- =====================================================================
alter table public.profiles            enable row level security;
alter table public.students            enable row level security;
alter table public.guardian_links      enable row level security;
alter table public.subjects            enable row level security;
alter table public.units               enable row level security;
alter table public.classes             enable row level security;
alter table public.class_members       enable row level security;
alter table public.lessons             enable row level security;
alter table public.lesson_records      enable row level security;
alter table public.staff_notes         enable row level security;
alter table public.assignments         enable row level security;
alter table public.assignment_status   enable row level security;
alter table public.assessments         enable row level security;
alter table public.scores              enable row level security;
alter table public.error_tags          enable row level security;
alter table public.unit_mastery        enable row level security;
alter table public.monthly_reports     enable row level security;
alter table public.materials           enable row level security;
alter table public.announcements       enable row level security;
alter table public.inquiries           enable row level security;
alter table public.counseling_requests enable row level security;
alter table public.invites             enable row level security;
alter table public.consents            enable row level security;
alter table public.audit_logs          enable row level security;
alter table public.student_registry    enable row level security;

-- profiles: 본인 + 원장. 본인은 이름·전화만 고칠 수 있다(역할은 못 바꿈)
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_director());
create policy profiles_director_all on public.profiles for all to authenticated
  using (public.is_director()) with check (public.is_director());
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (display_name, phone) on public.profiles to authenticated;
grant update on public.profiles to service_role;

-- students
create policy students_select on public.students for select to authenticated
  using (public.can_view_student(id));
create policy students_director_write on public.students for all to authenticated
  using (public.is_director()) with check (public.is_director());

-- student_registry(수강생 대장): 원장만
create policy registry_director on public.student_registry for all to authenticated
  using (public.is_director()) with check (public.is_director());

-- guardian_links: 원장만 관리, 보호자는 본인 연결만 조회
create policy guardian_links_select on public.guardian_links for select to authenticated
  using (guardian_id = auth.uid() or public.is_director());
create policy guardian_links_director_write on public.guardian_links for all to authenticated
  using (public.is_director()) with check (public.is_director());

-- 과목·단원: 로그인한 사람 모두 조회, 원장만 수정
create policy subjects_select on public.subjects for select to authenticated using (true);
create policy subjects_write on public.subjects for all to authenticated
  using (public.is_director()) with check (public.is_director());
create policy units_select on public.units for select to authenticated using (true);
create policy units_write on public.units for all to authenticated
  using (public.is_director()) with check (public.is_director());

-- classes / class_members
create policy classes_select on public.classes for select to authenticated
  using (public.staff_can_manage_class(id) or public.linked_to_class(id));
create policy classes_write on public.classes for all to authenticated
  using (public.is_director()) with check (public.is_director());
create policy class_members_select on public.class_members for select to authenticated
  using (public.staff_can_manage_class(class_id) or public.can_view_student(student_id));
create policy class_members_write on public.class_members for all to authenticated
  using (public.is_director()) with check (public.is_director());

-- lessons / lesson_records
create policy lessons_select on public.lessons for select to authenticated
  using (public.staff_can_manage_class(class_id) or public.linked_to_class(class_id));
create policy lessons_write on public.lessons for all to authenticated
  using (public.staff_can_manage_class(class_id)) with check (public.staff_can_manage_class(class_id));
create policy lesson_records_select on public.lesson_records for select to authenticated
  using (public.can_view_student(student_id));
create policy lesson_records_write on public.lesson_records for all to authenticated
  using (public.staff_can_see_student(student_id)) with check (public.staff_can_see_student(student_id));

-- staff_notes: 직원만
create policy staff_notes_all on public.staff_notes for all to authenticated
  using (public.staff_can_see_student(student_id)) with check (public.staff_can_see_student(student_id));

-- assignments
create policy assignments_select on public.assignments for select to authenticated
  using (public.staff_can_manage_class(class_id) or public.linked_to_class(class_id));
create policy assignments_write on public.assignments for all to authenticated
  using (public.staff_can_manage_class(class_id)) with check (public.staff_can_manage_class(class_id));
create policy assignment_status_select on public.assignment_status for select to authenticated
  using (public.can_view_student(student_id));
create policy assignment_status_write on public.assignment_status for all to authenticated
  using (public.staff_can_see_student(student_id)) with check (public.staff_can_see_student(student_id));

-- assessments / scores / error_tags / unit_mastery
create policy assessments_select on public.assessments for select to authenticated
  using (public.is_staff() or exists (
    select 1 from public.scores s where s.assessment_id = id and public.can_view_student(s.student_id)));
create policy assessments_write on public.assessments for all to authenticated
  using (public.is_director() or (class_id is not null and public.staff_can_manage_class(class_id)))
  with check (public.is_director() or (class_id is not null and public.staff_can_manage_class(class_id)));
create policy scores_select on public.scores for select to authenticated
  using (public.can_view_student(student_id));
create policy scores_write on public.scores for all to authenticated
  using (public.staff_can_see_student(student_id)) with check (public.staff_can_see_student(student_id));
create policy error_tags_select on public.error_tags for select to authenticated
  using (public.can_view_student(student_id));
create policy error_tags_write on public.error_tags for all to authenticated
  using (public.staff_can_see_student(student_id)) with check (public.staff_can_see_student(student_id));
create policy unit_mastery_select on public.unit_mastery for select to authenticated
  using (public.can_view_student(student_id));
create policy unit_mastery_write on public.unit_mastery for all to authenticated
  using (public.staff_can_see_student(student_id)) with check (public.staff_can_see_student(student_id));

-- monthly_reports: 직원은 담당 학생 초안까지, 학생·학부모는 '발송된 것'만
create policy reports_staff_select on public.monthly_reports for select to authenticated
  using (public.staff_can_see_student(student_id));
create policy reports_family_select on public.monthly_reports for select to authenticated
  using (status = 'sent' and (public.is_guardian_of(student_id) or public.is_self_student(student_id)));
-- 직원은 초안만 만들고 고칠 수 있다. 'sent'로 바꾸는 것은 승인 함수만 가능
create policy reports_staff_insert on public.monthly_reports for insert to authenticated
  with check (public.staff_can_see_student(student_id) and status = 'draft');
create policy reports_staff_update on public.monthly_reports for update to authenticated
  using (public.staff_can_see_student(student_id) and status = 'draft')
  with check (public.staff_can_see_student(student_id) and status = 'draft');

-- materials: 공개 범위 + 공개 시각
create policy materials_staff on public.materials for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy materials_family_select on public.materials for select to authenticated
  using (
    visible_from <= now() and (
      (audience = 'all_students' and public.my_role() in ('student', 'guardian'))
      or (audience = 'student' and public.can_view_student(audience_student_id))
      or (audience = 'class' and public.linked_to_class(audience_class_id))
      or (audience = 'level' and exists (
            select 1 from public.students s
            where s.school_level = audience_level and s.status = 'active'
              and (public.is_guardian_of(s.id) or public.is_self_student(s.id))))
    ));

-- announcements: 공개 공지는 누구나(로그인 없이), 나머지는 대상자만
create policy announcements_public on public.announcements for select to anon, authenticated
  using (is_public and published_at <= now());
create policy announcements_member on public.announcements for select to authenticated
  using (published_at <= now() and (
    public.is_staff()
    or (audience = 'all' and public.my_role() in ('student', 'guardian'))
    or (audience = 'class' and public.linked_to_class(audience_class_id))
    or (audience = 'level' and exists (
          select 1 from public.students s
          where s.school_level = audience_level and s.status = 'active'
            and (public.is_guardian_of(s.id) or public.is_self_student(s.id))))));
create policy announcements_write on public.announcements for all to authenticated
  using (public.is_director()) with check (public.is_director());

-- inquiries: 로그인 없이 작성만 가능, 열람은 원장만
create policy inquiries_insert on public.inquiries for insert to anon, authenticated
  with check (consent_privacy and status = 'new');
create policy inquiries_director on public.inquiries for all to authenticated
  using (public.is_director()) with check (public.is_director());

-- counseling_requests: 보호자는 자기 자녀 것만 신청·조회
create policy counseling_family_insert on public.counseling_requests for insert to authenticated
  with check (requested_by = auth.uid() and public.is_guardian_of(student_id) and status = 'requested');
create policy counseling_select on public.counseling_requests for select to authenticated
  using (requested_by = auth.uid() or public.is_director());
create policy counseling_director on public.counseling_requests for update to authenticated
  using (public.is_director()) with check (public.is_director());

-- invites / consents / audit_logs
create policy invites_director on public.invites for all to authenticated
  using (public.is_director()) with check (public.is_director());
create policy consents_select on public.consents for select to authenticated
  using (user_id = auth.uid() or public.is_director());
create policy consents_insert on public.consents for insert to authenticated
  with check (user_id = auth.uid());
create policy audit_director_select on public.audit_logs for select to authenticated
  using (public.is_director());

-- =====================================================================
-- 10. 업무 함수
-- =====================================================================

-- 월간 보고서 승인·발송: 원장만. 승인 순간의 내용을 스냅샷으로 고정한다.
-- (문자 발송은 앱이 이 함수 성공 뒤에 처리)
create or replace function public.approve_and_send_report(rid uuid) returns public.monthly_reports
language plpgsql security definer set search_path = public, extensions as $$
declare r public.monthly_reports;
begin
  if not public.is_director() then
    raise exception '원장만 승인할 수 있습니다';
  end if;
  update public.monthly_reports
     set status = 'sent', approved_by = auth.uid(), sent_at = now(),
         sent_snapshot = jsonb_build_object(
           'auto_summary', auto_summary, 'strengths', strengths, 'improvements', improvements,
           'overall', overall, 'next_plan', next_plan)
   where id = rid and status = 'draft'
  returning * into r;
  if r.id is null then
    raise exception '승인할 초안이 없습니다(이미 발송되었거나 존재하지 않음)';
  end if;
  insert into public.audit_logs (actor_id, action, table_name, row_id, detail)
  values (auth.uid(), 'report_sent', 'monthly_reports', rid::text,
          jsonb_build_object('student_id', r.student_id, 'month', r.report_month, 'version', r.version));
  return r;
end $$;

-- 발송된 보고서의 정정본 만들기: 기존 발송본은 그대로 남기고 새 초안(version+1)을 만든다
create or replace function public.create_report_revision(rid uuid) returns public.monthly_reports
language plpgsql security definer set search_path = public, extensions as $$
declare src public.monthly_reports; r public.monthly_reports;
begin
  if not public.is_director() then
    raise exception '원장만 정정본을 만들 수 있습니다';
  end if;
  select * into src from public.monthly_reports where id = rid and status = 'sent';
  if src.id is null then raise exception '발송된 보고서가 아닙니다'; end if;
  insert into public.monthly_reports (student_id, report_month, status, auto_summary, strengths,
         improvements, overall, next_plan, version)
  values (src.student_id, src.report_month, 'draft', src.auto_summary, src.strengths,
          src.improvements, src.overall, src.next_plan,
          (select max(version) + 1 from public.monthly_reports
            where student_id = src.student_id and report_month = src.report_month))
  returning * into r;
  return r;
end $$;

-- 초대 수락: 로그인한(카카오 등) 사용자가 초대 토큰으로 보호자 역할과 자녀 연결을 받는다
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
  where public.profiles.role = inv.role;   -- 기존 계정의 역할은 바꾸지 않는다
  if not exists (select 1 from public.profiles where id = uid and role = inv.role) then
    raise exception '이미 다른 역할로 가입된 계정입니다';
  end if;

  insert into public.consents (user_id, student_id, consent_type, version)
  values (uid, inv.student_id, 'privacy', p_privacy_version);

  if inv.role = 'guardian' then
    select * into s from public.students where id = inv.student_id;
    if s.birth_year is not null and extract(year from now())::int - s.birth_year < 15 then
      -- 만 14세 미만일 수 있는 학생(정확한 판단은 생년월일로 하되, 안전 쪽으로 동의를 받는다)
      if not coalesce(p_under14_consent, false) then
        raise exception '만 14세 미만 자녀는 법정대리인 동의가 필요합니다';
      end if;
      insert into public.consents (user_id, student_id, consent_type, version)
      values (uid, inv.student_id, 'guardian_for_under14', p_privacy_version);
    end if;
    insert into public.guardian_links (guardian_id, student_id, relation)
    values (uid, inv.student_id, inv.relation)
    on conflict (guardian_id, student_id) do update set active = true;
  end if;

  update public.invites set used_at = now(), used_by = uid where id = inv.id;
  insert into public.audit_logs (actor_id, action, table_name, row_id)
  values (uid, 'invite_accepted', 'invites', inv.id::text);
end $$;

-- 원장이 초대 링크 만들기: 원문 토큰은 한 번만 돌려주고 DB에는 해시만 저장
create or replace function public.create_guardian_invite(p_student_id uuid, p_relation text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare raw text := encode(gen_random_bytes(24), 'hex');
begin
  if not public.is_director() then raise exception '원장만 초대할 수 있습니다'; end if;
  insert into public.invites (token_hash, role, student_id, relation, created_by)
  values (encode(digest(raw, 'sha256'), 'hex'), 'guardian', p_student_id, p_relation, auth.uid());
  return raw;
end $$;

-- 학생 등록 시 수강생 대장 칸을 자동으로 만든다(생년월일·주소는 원장이 대장 화면에서 입력)
create or replace function public.create_registry_row() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  insert into public.student_registry (student_id, name, school, grade_label, enrolled_on)
  values (new.id, new.name, new.school, new.grade_label, new.enrolled_on);
  return new;
end $$;
create trigger students_registry after insert on public.students
  for each row execute function public.create_registry_row();

-- 퇴원 처리: 상태를 '퇴원'으로 바꾸고 5일 뒤 파기를 예약한다.
-- 대장에는 퇴원일과 보존기한(3년)을 적는다. 5일 안에는 재등록하면 그대로 되돌릴 수 있다.
create or replace function public.mark_student_left(p_student_id uuid, p_reason text default null) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_director() then raise exception '원장만 퇴원 처리할 수 있습니다'; end if;
  update public.students
     set status = 'left', left_on = current_date, purge_after = current_date + 5
   where id = p_student_id and status <> 'left';
  if not found then raise exception '이미 퇴원 상태이거나 없는 학생입니다'; end if;
  update public.class_members set left_on = current_date where student_id = p_student_id and left_on is null;
  update public.student_registry
     set left_on = current_date, retain_until = (current_date + interval '3 years')::date
   where student_id = p_student_id;
  insert into public.audit_logs (actor_id, action, table_name, row_id, detail)
  values (auth.uid(), 'student_left', 'students', p_student_id::text, jsonb_build_object('reason', p_reason));
end $$;

-- 재등록(파기 전, 퇴원 5일 이내만): 파기 예약을 취소하고 재원 상태로 되돌린다
create or replace function public.reenroll_student(p_student_id uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_director() then raise exception '원장만 재등록할 수 있습니다'; end if;
  update public.students set status = 'active', left_on = null, purge_after = null
   where id = p_student_id and status = 'left';
  if not found then raise exception '퇴원 상태인 학생이 아닙니다(이미 파기된 학생은 새로 등록하세요)'; end if;
  update public.student_registry set left_on = null, retain_until = null where student_id = p_student_id;
  insert into public.audit_logs (actor_id, action, table_name, row_id)
  values (auth.uid(), 'student_reenrolled', 'students', p_student_id::text);
end $$;

-- 파기 실행(매일 자동 실행): 파기 예정일이 지난 퇴원생의 학습관리 정보와 보호자 연락처를 지운다.
--  · 지우는 것: 수업기록, 과제, 성적, 오답, 성취도, 월간 보고서, 상담 메모·신청, 개인 자료, 반 이력,
--              보호자 연결, (다른 재원 자녀가 없는) 보호자 계정의 연락처, 학생 계정
--  · 남기는 것: 수강생 대장(3년), 동의 기록(대장과 함께), 개인정보가 없는 처리 기록
-- 실제 로그인 계정(auth) 삭제는 서버가 비밀키로 처리한다(아래 purge_accounts_due 목록 사용).
create or replace function public.purge_left_students(p_as_of date default current_date) returns int
language plpgsql security definer set search_path = public, extensions as $$
declare st record; n int := 0;
begin
  for st in select * from public.students
            where status = 'left' and purge_after is not null and purge_after <= p_as_of loop
    -- 동의 기록은 대장에 묶어 보존
    update public.consents c set registry_id = r.id
      from public.student_registry r
     where r.student_id = st.id and c.student_id = st.id;
    -- 다른 재원 자녀가 없는 보호자: 연락처 삭제 + 비활성화(계정 삭제 대상)
    update public.profiles p set phone = null, display_name = '탈퇴 보호자', is_active = false
     where p.role = 'guardian'
       and p.id in (select guardian_id from public.guardian_links where student_id = st.id)
       and not exists (select 1 from public.guardian_links g2 join public.students s2 on s2.id = g2.student_id
                        where g2.guardian_id = p.id and g2.student_id <> st.id and s2.status <> 'left');
    -- 학생 계정 비활성화
    update public.profiles set phone = null, display_name = '탈퇴 학생', is_active = false where id = st.user_id;
    -- 학생 행 삭제 → 연결된 학습관리 정보가 모두 함께 삭제(cascade). 대장은 student_id만 끊김.
    delete from public.students where id = st.id;
    insert into public.audit_logs (actor_id, action, table_name, row_id)
    values (auth.uid(), 'student_purged', 'students', st.id::text);
    n := n + 1;
  end loop;
  return n;
end $$;

-- 보존기한(퇴원 후 3년)이 지난 수강생 대장 파기
create or replace function public.purge_expired_registry(p_as_of date default current_date) returns int
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  delete from public.student_registry where retain_until is not null and retain_until < p_as_of;
  get diagnostics n = row_count;
  if n > 0 then
    insert into public.audit_logs (actor_id, action, table_name, detail)
    values (auth.uid(), 'registry_purged', 'student_registry', jsonb_build_object('count', n));
  end if;
  return n;
end $$;

-- 로그인 계정 삭제 대상(서버 전용): 비활성화된 보호자·학생 계정
create or replace view public.purge_accounts_due as
  select id from public.profiles where not is_active and display_name in ('탈퇴 보호자', '탈퇴 학생');
revoke all on public.purge_accounts_due from anon, authenticated;

-- 성적 변경 기록(누가 언제 무엇을 바꿨는지)
create or replace function public.log_score_change() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  insert into public.audit_logs (actor_id, action, table_name, row_id, detail)
  values (auth.uid(), lower(tg_op), 'scores', coalesce(new.assessment_id, old.assessment_id)::text,
          jsonb_build_object('student_id', coalesce(new.student_id, old.student_id),
                             'old', case when tg_op <> 'INSERT' then old.score end,
                             'new', case when tg_op <> 'DELETE' then new.score end));
  return coalesce(new, old);
end $$;
create trigger scores_audit after insert or update or delete on public.scores
  for each row execute function public.log_score_change();

-- 함수 실행 권한: 로그인한 사용자만
revoke execute on function public.approve_and_send_report(uuid) from public, anon;
revoke execute on function public.create_report_revision(uuid) from public, anon;
revoke execute on function public.accept_invite(text, text, text, text, boolean) from public, anon;
revoke execute on function public.create_guardian_invite(uuid, text) from public, anon;
revoke execute on function public.mark_student_left(uuid, text) from public, anon;
revoke execute on function public.reenroll_student(uuid) from public, anon;
-- 파기 함수는 자동 실행(서버)만 가능, 로그인 사용자는 직접 실행 불가
revoke execute on function public.purge_left_students(date) from public, anon, authenticated;
revoke execute on function public.purge_expired_registry(date) from public, anon, authenticated;
grant execute on function public.approve_and_send_report(uuid) to authenticated;
grant execute on function public.create_report_revision(uuid) to authenticated;
grant execute on function public.accept_invite(text, text, text, text, boolean) to authenticated;
grant execute on function public.create_guardian_invite(uuid, text) to authenticated;
grant execute on function public.mark_student_left(uuid, text) to authenticated;
grant execute on function public.reenroll_student(uuid) to authenticated;

-- 자동 실행 예시(Supabase의 pg_cron 확장을 켠 뒤): 매일 새벽 3시
-- select cron.schedule('purge-left-students', '0 3 * * *', $$select public.purge_left_students(); select public.purge_expired_registry();$$);

-- 원장이 계정의 역할·활성 상태를 바꾸기(일반 사용자는 역할 칸을 직접 고칠 수 없음)
create or replace function public.director_update_profile(p_user uuid, p_role public.user_role, p_active boolean)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_director() then raise exception '원장만 계정을 관리할 수 있습니다'; end if;
  if p_user = auth.uid() and (p_role <> 'director' or not p_active) then
    raise exception '원장 본인 계정은 여기서 바꿀 수 없습니다';
  end if;
  update public.profiles set role = p_role, is_active = p_active where id = p_user;
  insert into public.audit_logs (actor_id, action, table_name, row_id, detail)
  values (auth.uid(), 'profile_changed', 'profiles', p_user::text,
          jsonb_build_object('role', p_role, 'active', p_active));
end $$;
revoke execute on function public.director_update_profile(uuid, public.user_role, boolean) from public, anon;
grant execute on function public.director_update_profile(uuid, public.user_role, boolean) to authenticated;
