import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { LEVEL } from "@/lib/util";

export default async function NoticesPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { sb, profile } = await requireRole(["director", "teacher"]);
  const [{ data: list }, { data: classes }, { data: counsel }] = await Promise.all([
    sb.from("announcements").select("id, title, body, audience, audience_level, is_public, published_at, classes(name)").order("published_at", { ascending: false }).limit(30),
    sb.from("classes").select("id, name").eq("is_active", true).order("name"),
    sb.from("counseling_requests").select("id, topic, preferred_date, status, created_at, students(name), profiles(display_name)").order("created_at", { ascending: false }).limit(20),
  ]);

  async function add(fd: FormData) {
    "use server";
    const { sb, user } = await requireRole(["director"]);
    const aud = String(fd.get("audience"));
    const { error } = await sb.from("announcements").insert({
      title: String(fd.get("title")).trim(), body: String(fd.get("body")).trim(), created_by: user.id,
      is_public: fd.get("is_public") === "on",
      audience: aud.startsWith("level:") ? "level" : aud.startsWith("class:") ? "class" : "all",
      audience_level: aud.startsWith("level:") ? aud.slice(6) : null,
      audience_class_id: aud.startsWith("class:") ? aud.slice(6) : null,
    });
    if (error) redirect(`/admin/notices?error=${encodeURIComponent(error.message)}`);
    revalidatePath("/admin/notices");
  }
  async function remove(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    await sb.from("announcements").delete().eq("id", String(fd.get("id")));
    revalidatePath("/admin/notices");
  }
  async function setCounsel(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    await sb.from("counseling_requests").update({ status: String(fd.get("status")) }).eq("id", String(fd.get("id")));
    revalidatePath("/admin/notices");
  }

  const who = (n: any) => n.audience === "level" ? LEVEL[n.audience_level] : n.audience === "class" ? n.classes?.name : "전체";
  return (
    <>
      <div className="p-top"><div><p className="p-sub">학부모·학생 화면에 보이는 공지와 학부모 상담 신청</p><h1>공지·상담</h1></div></div>
      {error && <p className="err">{error}</p>}
      {profile.role === "director" && (
        <form action={add} className="card stack">
          <h2>새 공지</h2>
          <div className="row"><label className="f" style={{ flex: 1 }}>제목<input className="in" name="title" required /></label>
            <label className="f">받는 대상<select className="in" name="audience"><option value="all">전체 학부모·학생</option>
              {Object.entries(LEVEL).map(([k, v]) => <option key={k} value={`level:${k}`}>{v}만</option>)}
              {(classes ?? []).map((c) => <option key={c.id} value={`class:${c.id}`}>{c.name}만</option>)}</select></label></div>
          <label className="f">내용<textarea className="in" name="body" rows={4} required /></label>
          <label className="row small"><input type="checkbox" name="is_public" /> 홈페이지 공지사항에도 공개 (로그인 없이 누구나 봄 · 학생 이름 등 개인정보는 쓰지 마세요)</label>
          <button className="btn" style={{ alignSelf: "flex-start" }}>공지 올리기</button>
        </form>
      )}
      <div className="card tw"><h2>공지 목록</h2>
        <table className="t"><tbody>
          {(list ?? []).map((n: any) => (
            <tr key={n.id}><td className="small" style={{ whiteSpace: "nowrap" }}>{n.published_at.slice(0, 10)}</td><td><b>{n.title}</b><br /><span className="small muted">{n.body}</span></td><td><span className="chip gray">{who(n)}</span>{n.is_public && <><br /><span className="chip">홈페이지 공개</span></>}</td>
              <td>{profile.role === "director" && <form action={remove}><input type="hidden" name="id" value={n.id} /><button className="btn warn small">삭제</button></form>}</td></tr>
          ))}
          {(list ?? []).length === 0 && <tr><td className="muted">공지가 없습니다</td></tr>}
        </tbody></table>
      </div>
      <div className="card tw"><h2>학부모 상담 신청</h2>
        <table className="t"><tbody>
          {(counsel ?? []).map((c: any) => (
            <tr key={c.id}><td className="small">{c.created_at.slice(0, 10)}</td><td>{c.students?.name} · {c.profiles?.display_name}<br /><span className="small muted">{c.topic}{c.preferred_date ? ` · 희망일 ${c.preferred_date}` : ""}</span></td>
              <td><form action={setCounsel} className="row"><input type="hidden" name="id" value={c.id} />
                <select className="in" name="status" defaultValue={c.status}><option value="requested">신청됨</option><option value="scheduled">일정 잡음</option><option value="done">완료</option><option value="cancelled">취소</option></select>
                {profile.role === "director" && <button className="btn ghost small">변경</button>}</form></td></tr>
          ))}
          {(counsel ?? []).length === 0 && <tr><td className="muted">상담 신청이 없습니다</td></tr>}
        </tbody></table>
      </div>
    </>
  );
}
