# 로그인 화면(관리자·학부모·학생) 켜는 방법

## 1. Supabase에 데이터베이스 만들기
Supabase → 프로젝트 `hongssam-dev` → 왼쪽 **SQL Editor** → **New query**
아래 파일 내용을 순서대로 붙여 넣고 **Run** (하나씩)
1. `supabase/01_schema.sql` — 표와 접근권한(RLS)
2. `supabase/02_app_additions.sql` — 학생 초대·원장 지정 기능
3. `supabase/03_sample_data.sql` — 미리보기용 가상 학생 (개원 전 삭제)

## 2. 이메일 인증 끄기
Authentication → Sign In / Providers → Email → **Confirm email 끄기** → Save
(초대 링크가 있어야만 학원 정보가 보이므로 안전합니다)

## 3. 원장 계정 만들기
Authentication → Users → **Add user → Create new user** (이메일·비밀번호, Auto Confirm 체크)
SQL Editor에서 실행: `select public.setup_director('원장님이메일', '홍효진');`

## 4. Vercel에 연결 정보 넣기
Supabase → 상단 **Connect**(또는 Project Settings → API)에서 Project URL과 anon(publishable) 키 복사
Vercel → hongssam → Settings → Environment Variables
- `NEXT_PUBLIC_SUPABASE_URL` = Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon 또는 publishable 키
저장 후 Deployments → 맨 위 배포 → **Redeploy**

⚠️ service_role(secret) 키는 절대 넣지 않습니다.

## 5. 확인
- https://hongssam.vercel.app/login → 원장 계정으로 로그인 → 관리자 화면
- 학생·보호자 → 샘플 학생A → 보호자 초대 링크 → 시크릿 창에서 열어 다른 이메일로 가입 → 학부모 화면
