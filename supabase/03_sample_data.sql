-- =====================================================================
-- 홍쌤 수학 · 미리보기용 샘플 데이터 (가상 학생 · 테스트 전용)
--  - 실제 학생 정보가 아닙니다. 화면 확인용입니다.
--  - 개원 전에 아래 '샘플 지우기' 부분을 실행해 모두 지우세요.
-- =====================================================================
do $$
declare
  subj_mid int; subj_ele int; subj_high int;
  u int[];
  cls_a uuid; cls_ind uuid;
  sids uuid[] := '{}';
  sid uuid; les uuid; asm uuid;
  names text[] := array['샘플 학생A','샘플 학생B','샘플 학생C','샘플 학생D','샘플 학생E','샘플 학생F'];
  base int[] := array[72, 80, 65, 88, 76, 70];
  d date; i int; k int; n int := 0;
  att text; hw text;
begin
  insert into public.subjects (name, school_level, course_name) values ('수학', 'middle', '중2') returning id into subj_mid;
  insert into public.subjects (name, school_level, course_name) values ('수학', 'elementary', '초5') returning id into subj_ele;
  insert into public.subjects (name, school_level, course_name) values ('수학', 'high', '공통수학1') returning id into subj_high;

  with t(title, ord) as (values ('유리수와 순환소수',1),('식의 계산',2),('일차부등식',3),('연립방정식',4),('일차함수와 그래프',5),('일차함수와 일차방정식',6))
  insert into public.units (subject_id, title, sort_order) select subj_mid, title, ord from t;
  select array_agg(id order by sort_order) into u from public.units where subject_id = subj_mid;
  insert into public.units (subject_id, title, sort_order) values (subj_ele, '분수의 덧셈과 뺄셈', 1), (subj_ele, '다각형의 둘레와 넓이', 2);
  insert into public.units (subject_id, title, sort_order) values (subj_high, '다항식의 연산', 1), (subj_high, '나머지정리', 2);

  insert into public.classes (name, class_type, subject_id, schedule_note)
    values ('[샘플] 중2 수학 A반', 'group', subj_mid, '월·수·금 18:00') returning id into cls_a;
  insert into public.classes (name, class_type, subject_id, schedule_note)
    values ('[샘플] 개별진도반', 'individual', null, '화·목 17:00') returning id into cls_ind;

  for i in 1..6 loop
    insert into public.students (name, school, grade_label, school_level, birth_year, enrolled_on)
    values (names[i], '샘플중학교', '중2', 'middle', extract(year from current_date)::int - 14, current_date - 40)
    returning id into sid;
    sids := sids || sid;
    insert into public.class_members (class_id, student_id, joined_on) values (cls_a, sid, current_date - 40);
  end loop;
  insert into public.students (name, school, grade_label, school_level, birth_year, enrolled_on)
    values ('샘플 학생G', '샘플초등학교', '초5', 'elementary', extract(year from current_date)::int - 11, current_date - 30) returning id into sid;
  insert into public.class_members (class_id, student_id, joined_on) values (cls_ind, sid, current_date - 30);
  insert into public.students (name, school, grade_label, school_level, birth_year, enrolled_on)
    values ('샘플 학생H', '샘플고등학교', '고1', 'high', extract(year from current_date)::int - 16, current_date - 30) returning id into sid;
  insert into public.class_members (class_id, student_id, joined_on) values (cls_ind, sid, current_date - 30);

  -- 최근 6주 동안 월·수·금 수업
  for d in select g::date from generate_series(current_date - 42, current_date - 1, interval '1 day') g
           where extract(isodow from g) in (1, 3, 5) loop
    n := n + 1;
    insert into public.lessons (class_id, lesson_date) values (cls_a, d) returning id into les;
    for k in 1..6 loop
      att := case when (k + n) % 11 = 0 then 'absent' when (k + n) % 7 = 0 then 'late' else 'present' end;
      hw  := case when att = 'absent' then 'none' when (k * n) % 9 = 0 then 'missing' when (k + n) % 5 = 0 then 'partial' else 'done' end;
      insert into public.lesson_records (lesson_id, student_id, attendance, unit_id, textbook_pages, homework_status, attitude, public_note)
      values (les, sids[k], att, u[least(6, 3 + n / 6)], (20 + n * 3) || '~' || (23 + n * 3) || '쪽', hw,
              case when att = 'absent' then null else 2 + ((k + n) % 2) end,
              case when att = 'absent' then null
                   when (k + n) % 3 = 0 then '풀이 과정을 끝까지 적는 습관이 좋아지고 있어요.'
                   when (k + n) % 3 = 1 then '개념 질문을 스스로 정리해 왔어요.'
                   else '계산 실수를 줄이기 위해 검산을 연습했어요.' end);
    end loop;
  end loop;

  -- 단원평가 3회
  for i in 1..3 loop
    insert into public.assessments (class_id, kind, title, taken_on, max_score)
    values (cls_a, 'unit', '단원평가 ' || i || '회', current_date - 35 + i * 10, 100) returning id into asm;
    for k in 1..6 loop
      insert into public.scores (assessment_id, student_id, score) values (asm, sids[k], least(100, base[k] + (i - 1) * 6 - (k % 2) * 2));
    end loop;
    insert into public.error_tags (student_id, assessment_id, unit_id, tag) values
      (sids[1], asm, u[5], '문제 해석'), (sids[1], asm, u[4], '계산 실수'), (sids[3], asm, u[4], '개념 부족');
  end loop;

  insert into public.unit_mastery (student_id, unit_id, level) select sids[1], u[x], case when x < 4 then 3 when x = 4 then 2 else 1 end from generate_series(1, 5) x;

  insert into public.staff_notes (student_id, note_type, body)
  values (sids[2], 'lesson', '[샘플 비공개 메모] 최근 피곤해 보임. 다음 주 상담 때 확인.');

  insert into public.announcements (title, body, audience)
  values ('[샘플] 1월 진단평가 일정 안내', '신입생 진단평가는 상담 후 개별 일정으로 진행합니다.', 'all');
end $$;

-- ---------------------------------------------------------------------
-- 샘플 지우기 (개원 전 실행) — 아래 주석을 풀고 실행하세요
-- ---------------------------------------------------------------------
-- delete from public.students where name like '샘플 학생%';
-- delete from public.student_registry where name like '샘플 학생%';
-- delete from public.classes where name like '[샘플]%';
-- delete from public.assessments where title like '단원평가 _회' and class_id is null;
-- delete from public.announcements where title like '[샘플]%';
-- delete from public.subjects where id not in (select subject_id from public.classes where subject_id is not null);
