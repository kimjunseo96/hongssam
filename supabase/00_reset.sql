-- 처음부터 다시 만들 때만 실행 (public 안의 표·함수를 모두 지웁니다)
-- 실제 학생 데이터가 들어간 뒤에는 절대 실행하지 마세요.
drop schema if exists public cascade;
create schema public;
grant usage on schema public to anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
