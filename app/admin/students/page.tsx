import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { LEVEL, STATUS } from "@/lib/util";

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ show?: string; error?: string }> }) {
  const { show, error } = await searchParams;
  const { sb, profile } = await requireRole(["director", "teacher"]);
  const isDirector = profile.role === "director";
  let q = sb.from("students").select("id, name, school, grade_label, school_level, status, enrolled_on, user_id, class_members(left_on, classes(name)), guardian_links(active)").order("school_level").order("grade_label").order("name");
  if (show !== "all") q = q.neq("status", "left");
  const { data: students } = await q;

  async function addStudent(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    const year = Number(fd.get("birth_year")) || null;
    const { data, error } = await sb.from("students").insert({
      name: String(fd.get("name")).trim(),
      school: String(fd.get("school") ?? "").trim() || null,
      grade_label: String(fd.get("grade_label")).trim(),
      school_level: String(fd.get("school_level")),
      birth_year: year,
      enrolled_on: String(fd.get("enrolled_on") || "") || undefined,
    }).select("id").single();
    if (error) redirect(`/admin/students?error=${encodeURIComponent(error.message)}`);
    revalidatePath("/admin/students");
    redirect(`/admin/students/${data!.id}`);
  }

  return (
    <>
      <div className="p-top">
        <div><p className="p-sub">학생 {students?.length ?? 0}명 {show === "all" ? "(퇴원 포함)" : "(재원·휴원)"}</p><h1>학생·보호자</h1></div>
        <Link className="btn ghost small" href={show === "all" ? "/admin/students" : "/admin/students?show=all"}>{show === "all" ? "재원생만 보기" : "퇴원생도 보기"}</Link>
      </div>
      {error && <p className="err">{error}</p>}
      <div className="card tw">
        <table className="t">
          <thead><tr><th>이름</th><th>학년</th><th>학교</th><th>반</th><th>보호자 계정</th><th>학생 계정</th><th>상태</th></tr></thead>
          <tbody>
            {(students ?? []).map((s: any) => (
              <tr key={s.id}>
                <td><Link href={`/admin/students/${s.id}`} style={{ fontWeight: 500 }}>{s.name}</Link></td>
                <td>{s.grade_label} <span className="muted small">{LEVEL[s.school_level]}</span></td>
                <td>{s.school ?? "-"}</td>
                <td className="small">{(s.class_members ?? []).filter((m: any) => !m.left_on).map((m: any) => m.classes?.name).join(", ") || "-"}</td>
                <td>{(s.guardian_links ?? []).filter((g: any) => g.active).length > 0 ? <span className="chip">연결 {(s.guardian_links ?? []).filter((g: any) => g.active).length}</span> : <span className="chip gray">없음</span>}</td>
                <td>{s.user_id ? <span className="chip">연결</span> : <span className="chip gray">없음</span>}</td>
                <td><span className={`chip ${s.status === "left" ? "red" : s.status === "paused" ? "warn" : ""}`}>{STATUS[s.status]}</span></td>
              </tr>
            ))}
            {(students ?? []).length === 0 && <tr><td colSpan={7} className="muted">등록된 학생이 없습니다</td></tr>}
          </tbody>
        </table>
      </div>
      {isDirector && (
        <form action={addStudent} className="card stack">
          <h2>새 학생 등록</h2>
          <p className="small muted" style={{ margin: 0 }}>등록하면 수강생 대장 칸이 자동으로 만들어집니다. 생년월일·주소는 대장에만 따로 적습니다.</p>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label className="f">이름<input className="in" name="name" required /></label>
            <label className="f">학년 (예: 중2)<input className="in" name="grade_label" required style={{ width: 110 }} /></label>
            <label className="f">학교급<select className="in" name="school_level" defaultValue="middle"><option value="elementary">초등부</option><option value="middle">중등부</option><option value="high">고등부</option></select></label>
            <label className="f">학교<input className="in" name="school" /></label>
            <label className="f">출생연도<input className="in" name="birth_year" type="number" min={2005} max={2025} style={{ width: 110 }} /></label>
            <label className="f">등록일<input className="in" name="enrolled_on" type="date" /></label>
            <button className="btn" type="submit">등록</button>
          </div>
        </form>
      )}
    </>
  );
}
