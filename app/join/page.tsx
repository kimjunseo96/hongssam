import "../portal.css";
import { redirect } from "next/navigation";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { homeFor, type Role } from "@/lib/auth";

export const metadata = { title: "가입하기 | 홍쌤 수학" };
const PRIVACY_VERSION = "2027-01-v1";

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token = "", error } = await searchParams;

  async function join(formData: FormData) {
    "use server";
    const tok = String(formData.get("token") ?? "");
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim() || null;
    const back = (msg: string) => redirect(`/join?token=${encodeURIComponent(tok)}&error=${encodeURIComponent(msg)}`);
    if (formData.get("privacy") !== "on") back("개인정보 수집·이용에 동의해 주세요.");
    if (password.length < 8) back("비밀번호는 8자 이상으로 정해 주세요.");
    const sb = await createClient();
    // 새 계정 만들기 → 이미 있는 이메일이면 로그인으로 처리
    let { data, error: e1 } = await sb.auth.signUp({ email, password });
    if (e1 || !data.session) {
      const r = await sb.auth.signInWithPassword({ email, password });
      if (r.error || !r.data.session) {
        back(e1?.message?.includes("already") || r.error ? "이미 가입된 이메일이면 비밀번호를 확인해 주세요. 처음 가입이라면 잠시 뒤 다시 시도해 주세요." : "가입을 완료할 수 없습니다.");
      }
      data = r.data as typeof data;
    }
    const { error: e2 } = await sb.rpc("accept_invite", {
      raw_token: tok, p_display_name: name, p_phone: phone,
      p_privacy_version: PRIVACY_VERSION, p_under14_consent: formData.get("under14") === "on",
    });
    if (e2) back(e2.message);
    const { data: p } = await sb.from("profiles").select("role").eq("id", data.user!.id).maybeSingle();
    redirect(homeFor((p?.role ?? "guardian") as Role));
  }

  return (
    <div className="p-root" style={{ display: "flex", justifyContent: "center", padding: 24 }}>
      <div className="card" style={{ width: "100%", maxWidth: 460, padding: 28 }}>
        <p style={{ margin: "0 0 18px", fontFamily: "'Noto Serif KR', serif", fontWeight: 700, fontSize: 24 }}>홍쌤 <span className="muted" style={{ fontFamily: "inherit", fontSize: 14, fontWeight: 400 }}>수학 전문</span></p>
        <h1 style={{ margin: "0 0 6px", fontSize: 21 }}>학부모·학생 전용 페이지 가입</h1>
        <p className="p-sub">원장님이 보내 드린 초대 링크로만 가입할 수 있습니다. 가입하면 우리 아이(또는 본인)의 기록만 보입니다.</p>
        {!supabaseConfigured && <p className="notice" style={{ marginTop: 12 }}>아직 데이터베이스 연결 설정 전입니다.</p>}
        {!token && <p className="err" style={{ marginTop: 12 }}>초대 링크가 올바르지 않습니다. 원장님께 링크를 다시 받아 주세요.</p>}
        {error && <p className="err" style={{ marginTop: 12 }}>{error}</p>}
        <form action={join} className="stack" style={{ marginTop: 16 }}>
          <input type="hidden" name="token" value={token} />
          <label className="f">이름<input className="in" name="name" required placeholder="예: 김OO (학생A 어머니)" /></label>
          <label className="f">휴대폰 번호 (알림용, 선택)<input className="in" name="phone" type="tel" placeholder="010-0000-0000" /></label>
          <label className="f">이메일 (로그인 아이디)<input className="in" name="email" type="email" required autoComplete="email" /></label>
          <label className="f">비밀번호 (8자 이상)<input className="in" name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
          <div className="card" style={{ background: "#F8F6EF", fontSize: 13 }}>
            <p style={{ margin: "0 0 6px", fontWeight: 700 }}>개인정보 수집·이용 안내</p>
            <p style={{ margin: 0 }}>수집 항목: 이름, 휴대폰 번호, 이메일 · 목적: 학습 기록 열람, 학습보고서·공지 안내 · 보관: 퇴원 후 5일 이내 파기(법정 장부는 법령에 따른 기간 보관)</p>
          </div>
          <label className="row small"><input type="checkbox" name="privacy" required /> 위 개인정보 수집·이용에 동의합니다 (필수)</label>
          <label className="row small"><input type="checkbox" name="under14" /> 자녀가 만 14세 미만이며, 법정대리인으로서 자녀 정보 처리에 동의합니다</label>
          <button className="btn" type="submit" disabled={!token || !supabaseConfigured} style={{ height: 46 }}>가입하고 시작하기</button>
        </form>
      </div>
    </div>
  );
}
