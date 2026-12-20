import "../portal.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { getSession, homeFor, type Role } from "@/lib/auth";

export const metadata = { title: "로그인 | 홍쌤 수학" };

const errors: Record<string, string> = {
  fail: "이메일 또는 비밀번호가 맞지 않습니다.",
  noprofile: "아직 학원 계정이 연결되지 않았습니다. 원장님께 받은 초대 링크로 가입을 마쳐 주세요.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (supabaseConfigured) {
    const s = await getSession();
    if (s.profile?.is_active) redirect(homeFor(s.profile.role));
  }

  async function login(formData: FormData) {
    "use server";
    const sb = await createClient();
    const { data, error } = await sb.auth.signInWithPassword({
      email: String(formData.get("email") ?? "").trim(),
      password: String(formData.get("password") ?? ""),
    });
    if (error || !data.user) redirect("/login?error=fail");
    const { data: p } = await sb.from("profiles").select("role, is_active").eq("id", data.user.id).maybeSingle();
    if (!p || !p.is_active) redirect("/login?error=noprofile");
    redirect(homeFor(p.role as Role));
  }

  return (
    <div className="p-root" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div className="card" style={{ width: "100%", maxWidth: 400, padding: 32 }}>
        <Link href="/" style={{ textDecoration: "none", display: "flex", alignItems: "baseline", gap: 8, marginBottom: 24 }}>
          <span style={{ fontFamily: "'Noto Serif KR', serif", fontWeight: 700, fontSize: 26 }}>홍쌤</span>
          <span className="muted">수학 전문</span>
        </Link>
        <h1 style={{ margin: "0 0 4px", fontSize: 22 }}>로그인</h1>
        <p className="p-sub" style={{ marginBottom: 20 }}>원장·학부모·학생 모두 이 화면에서 로그인합니다. 계정에 맞는 화면이 자동으로 열립니다.</p>
        {!supabaseConfigured && <p className="notice">아직 데이터베이스 연결 설정 전입니다. 설정이 끝나면 로그인할 수 있습니다.</p>}
        {error && errors[error] && <p className="err">{errors[error]}</p>}
        <form action={login} className="stack" style={{ marginTop: 12 }}>
          <label className="f">이메일<input className="in" name="email" type="email" required autoComplete="email" /></label>
          <label className="f">비밀번호<input className="in" name="password" type="password" required autoComplete="current-password" /></label>
          <button className="btn" type="submit" disabled={!supabaseConfigured} style={{ height: 46, marginTop: 6 }}>로그인</button>
        </form>
        <p className="small muted" style={{ marginTop: 18 }}>처음이신가요? 원장님께 받은 <b>초대 링크</b>로 들어오면 가입할 수 있습니다.</p>
      </div>
    </div>
  );
}
