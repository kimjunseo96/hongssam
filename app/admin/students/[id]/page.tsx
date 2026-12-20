import Link from "next/link";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { ATT, HW, LEVEL, STATUS, KIND, shortDate } from "@/lib/util";

export default async function StudentDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ invite?: string; kind?: string; error?: string }> }) {
  const { id } = await params;
  const { invite, kind, error } = await searchParams;
  const { sb, profile } = await requireRole(["director", "teacher"]);
  const isDirector = profile.role === "director";
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  const [{ data: s }, { data: links }, { data: recs }, { data: scores }, { data: notes }, { data: classes }, { data: tags }] = await Promise.all([
    sb.from("students").select("*, class_members(class_id, left_on, classes(name))").eq("id", id).maybeSingle(),
    sb.from("guardian_links").select("guardian_id, relation, active, profiles(display_name, phone)").eq("student_id", id),
    sb.from("lesson_records").select("id, attendance, homework_status, attitude, public_note, textbook_pages, lessons(lesson_date, classes(name)), units(title)").eq("student_id", id).order("lesson_id").limit(200),
    sb.from("scores").select("score, grade_label, cause_note, assessments(id, title, taken_on, max_score, kind)").eq("student_id", id),
    sb.from("staff_notes").select("id, body, note_type, created_at").eq("student_id", id).order("created_at", { ascending: false }),
    sb.from("classes").select("id, name").eq("is_active", true).order("name"),
    sb.from("error_tags").select("tag").eq("student_id", id),
  ]);
  if (!s) return <p className="err">학생을 찾을 수 없거나 볼 권한이 없습니다.</p>;

  const records = (recs ?? []).sort((a: any, b: any) => (b.lessons?.lesson_date ?? "").localeCompare(a.lessons?.lesson_date ?? "")).slice(0, 12);
  const sc = (scores ?? []).sort((a: any, b: any) => (a.assessments?.taken_on ?? "").localeCompare(b.assessments?.taken_on ?? ""));
  const tagCount: Record<string, number> = {};
  (tags ?? []).forEach((t: any) => (tagCount[t.tag] = (tagCount[t.tag] ?? 0) + 1));
  const back = `/admin/students/${id}`;

  async function makeInvite(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    const k = String(fd.get("kind"));
    const { data, error } = k === "student"
      ? await sb.rpc("create_student_invite", { p_student_id: id })
      : await sb.rpc("create_guardian_invite", { p_student_id: id, p_relation: String(fd.get("relation") || "보호자") });
    if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);
    redirect(`${back}?invite=${data}&kind=${k}`);
  }
  async function addNote(fd: FormData) {
    "use server";
    const { sb, user } = await requireRole(["director", "teacher"]);
    const body = String(fd.get("body") ?? "").trim();
    if (body) await sb.from("staff_notes").insert({ student_id: id, note_type: String(fd.get("note_type") || "other"), body, created_by: user.id });
    revalidatePath(back);
  }
  async function addToClass(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    const { error } = await sb.from("class_members").upsert({ class_id: String(fd.get("class_id")), student_id: id, left_on: null });
    if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);
    revalidatePath(back);
  }
  async function leaveClass(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    await sb.from("class_members").update({ left_on: new Date().toISOString().slice(0, 10) }).eq("class_id", String(fd.get("class_id"))).eq("student_id", id);
    revalidatePath(back);
  }
  async function setStatus(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    const act = String(fd.get("act"));
    const r = act === "leave" ? await sb.rpc("mark_student_left", { p_student_id: id, p_reason: null })
      : act === "reenroll" ? await sb.rpc("reenroll_student", { p_student_id: id })
      : await sb.from("students").update({ status: act === "pause" ? "paused" : "active" }).eq("id", id);
    if (r.error) redirect(`${back}?error=${encodeURIComponent(r.error.message)}`);
    revalidatePath(back);
  }

  return (
    <>
      <div className="p-top">
        <div><p className="p-sub"><Link href="/admin/students">학생·보호자</Link> › 학생 상세</p>
          <h1>{s.name} <span className="muted" style={{ fontSize: 16, fontWeight: 400 }}>{s.grade_label} · {LEVEL[s.school_level]} · {s.school ?? "학교 미입력"}</span></h1></div>
        <span className={`chip ${s.status === "left" ? "red" : s.status === "paused" ? "warn" : ""}`}>{STATUS[s.status]}{s.status === "left" && s.purge_after ? ` · ${s.purge_after} 파기 예정` : ""}</span>
      </div>
      {error && <p className="err">{error}</p>}
      {invite && (
        <div className="ok">
          <b>{kind === "student" ? "학생" : "보호자"} 초대 링크가 만들어졌습니다.</b> 이 링크는 지금 한 번만 보입니다. 복사해서 문자로 보내 주세요 (7일 동안 유효).
          <div style={{ marginTop: 8, padding: "8px 10px", background: "#fff", borderRadius: 6, fontFamily: "monospace", fontSize: 13 }}>{origin}/join?token={invite}</div>
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        <div className="card stack">
          <h2>반</h2>
          {(s.class_members ?? []).filter((m: any) => !m.left_on).map((m: any) => (
            <form key={m.class_id} action={leaveClass} className="row" style={{ justifyContent: "space-between" }}>
              <span>{m.classes?.name}</span><input type="hidden" name="class_id" value={m.class_id} />
              {isDirector && <button className="btn ghost small">반에서 빼기</button>}
            </form>
          ))}
          {isDirector && (
            <form action={addToClass} className="row">
              <select className="in" name="class_id" required>{(classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <button className="btn small">반에 넣기</button>
            </form>
          )}
        </div>
        <div className="card stack">
          <h2>보호자·학생 계정</h2>
          {(links ?? []).map((g: any) => (
            <p key={g.guardian_id} style={{ margin: 0 }}>{g.profiles?.display_name} <span className="muted small">{g.relation} · {g.profiles?.phone ?? "번호 없음"}</span> {!g.active && <span className="chip gray">연결 해제</span>}</p>
          ))}
          {(links ?? []).length === 0 && <p className="muted small" style={{ margin: 0 }}>연결된 보호자가 없습니다</p>}
          <p className="small" style={{ margin: 0 }}>학생 계정: {s.user_id ? <span className="chip">연결됨</span> : <span className="chip gray">없음</span>}</p>
          {isDirector && (
            <div className="row">
              <form action={makeInvite} className="row"><input type="hidden" name="kind" value="guardian" />
                <select className="in" name="relation" defaultValue="어머니"><option>어머니</option><option>아버지</option><option>보호자</option></select>
                <button className="btn small">보호자 초대 링크</button></form>
              {!s.user_id && <form action={makeInvite}><input type="hidden" name="kind" value="student" /><button className="btn ghost small">학생 초대 링크</button></form>}
            </div>
          )}
        </div>
        <div className="card stack">
          <h2>평가 결과</h2>
          {sc.map((x: any) => (
            <div key={x.assessments?.id}>
              <div className="row" style={{ justifyContent: "space-between" }}><span className="small">{shortDate(x.assessments?.taken_on)} {x.assessments?.title} <span className="muted">{KIND[x.assessments?.kind]}</span></span><b>{x.score ?? "-"}{x.grade_label ? ` (${x.grade_label})` : ""}</b></div>
              <div className="bar"><i style={{ width: `${Math.min(100, (Number(x.score) / Number(x.assessments?.max_score || 100)) * 100)}%` }} /></div>
            </div>
          ))}
          {sc.length === 0 && <p className="muted small" style={{ margin: 0 }}>평가 기록이 없습니다</p>}
          {Object.keys(tagCount).length > 0 && <p className="small" style={{ margin: 0 }}>오답 유형: {Object.entries(tagCount).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}회`).join(" · ")}</p>}
        </div>
      </div>

      <div className="card tw">
        <h2>최근 수업 기록 <span className="small muted" style={{ fontWeight: 400 }}>학부모·학생에게도 보이는 내용</span></h2>
        <table className="t">
          <thead><tr><th>날짜</th><th>반</th><th>출결</th><th>진도</th><th>과제</th><th>태도</th><th>한 줄 피드백</th></tr></thead>
          <tbody>
            {records.map((r: any) => (
              <tr key={r.id}><td>{shortDate(r.lessons?.lesson_date ?? "")}</td><td className="small">{r.lessons?.classes?.name}</td><td>{ATT[r.attendance] ?? "-"}</td>
                <td className="small">{r.units?.title ?? "-"} {r.textbook_pages ?? ""}</td><td>{HW[r.homework_status] ?? "-"}</td><td>{r.attitude ?? "-"}</td><td className="small">{r.public_note ?? ""}</td></tr>
            ))}
            {records.length === 0 && <tr><td colSpan={7} className="muted">수업 기록이 없습니다</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="card note-private stack">
        <h2>🔒 비공개 메모 <span className="small muted" style={{ fontWeight: 400 }}>원장·강사만 봄 · 학부모·학생에게 보이지 않음</span></h2>
        {(notes ?? []).map((n: any) => <p key={n.id} style={{ margin: 0 }}><span className="muted small">{n.created_at.slice(0, 10)}</span> {n.body}</p>)}
        <form action={addNote} className="row">
          <select className="in" name="note_type" defaultValue="other"><option value="lesson">수업</option><option value="counseling">상담</option><option value="other">기타</option></select>
          <input className="in" name="body" placeholder="메모 내용" style={{ flex: 1, minWidth: 200 }} />
          <button className="btn small">메모 추가</button>
        </form>
      </div>

      {isDirector && (
        <div className="card stack">
          <h2>상태 변경</h2>
          <p className="small muted" style={{ margin: 0 }}>퇴원 처리하면 5일 뒤 학습 기록과 보호자 연락처가 자동 파기됩니다. 5일 안에는 재등록으로 되돌릴 수 있고, 수강생 대장은 3년 보관됩니다.</p>
          <form action={setStatus} className="row">
            {s.status === "active" && <><button name="act" value="pause" className="btn ghost small">휴원</button><button name="act" value="leave" className="btn warn small">퇴원 처리</button></>}
            {s.status === "paused" && <><button name="act" value="active" className="btn small">재원으로</button><button name="act" value="leave" className="btn warn small">퇴원 처리</button></>}
            {s.status === "left" && <button name="act" value="reenroll" className="btn small">재등록 (파기 전)</button>}
          </form>
        </div>
      )}
    </>
  );
}
