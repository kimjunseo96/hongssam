import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { LEVEL } from "@/lib/util";

export default async function ClassesPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { sb, profile } = await requireRole(["director", "teacher"]);
  const isDirector = profile.role === "director";
  const [{ data: classes }, { data: subjects }] = await Promise.all([
    sb.from("classes").select("id, name, class_type, schedule_note, is_active, subjects(name, course_name, school_level), class_members(left_on, students(id, name, grade_label))").order("is_active", { ascending: false }).order("name"),
    sb.from("subjects").select("id, name, course_name, school_level").order("school_level"),
  ]);

  async function addClass(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    const { error } = await sb.from("classes").insert({
      name: String(fd.get("name")).trim(), class_type: String(fd.get("class_type")),
      subject_id: Number(fd.get("subject_id")) || null, schedule_note: String(fd.get("schedule_note") ?? "").trim() || null,
    });
    if (error) redirect(`/admin/classes?error=${encodeURIComponent(error.message)}`);
    revalidatePath("/admin/classes");
  }
  async function addSubject(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    const { data, error } = await sb.from("subjects").insert({ name: "수학", school_level: String(fd.get("school_level")), course_name: String(fd.get("course_name")).trim() }).select("id").single();
    if (error) redirect(`/admin/classes?error=${encodeURIComponent(error.message)}`);
    const units = String(fd.get("units") ?? "").split("\n").map((u) => u.trim()).filter(Boolean);
    if (units.length) await sb.from("units").insert(units.map((title, i) => ({ subject_id: data!.id, title, sort_order: i + 1 })));
    revalidatePath("/admin/classes");
  }
  async function toggle(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director"]);
    await sb.from("classes").update({ is_active: fd.get("active") === "true" }).eq("id", String(fd.get("id")));
    revalidatePath("/admin/classes");
  }

  return (
    <>
      <div className="p-top"><div><p className="p-sub">반을 만들고 학생은 학생 상세 화면에서 반에 넣습니다</p><h1>반 관리</h1></div></div>
      {error && <p className="err">{error}</p>}
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        {(classes ?? []).map((c: any) => {
          const members = (c.class_members ?? []).filter((m: any) => !m.left_on);
          return (
            <div key={c.id} className="card stack" style={{ opacity: c.is_active ? 1 : 0.6 }}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h2 style={{ margin: 0 }}>{c.name}</h2>
                <span className="chip gray">{c.class_type === "group" ? "그룹반" : "개별 진도"}</span>
              </div>
              <p className="small muted" style={{ margin: 0 }}>{c.subjects ? `${c.subjects.course_name ?? ""} ${LEVEL[c.subjects.school_level] ?? ""}` : "과정 미지정"} · {c.schedule_note ?? "시간 미입력"}</p>
              <p className="small" style={{ margin: 0 }}>{members.length}명: {members.map((m: any) => m.students?.name).join(", ") || "-"}</p>
              <div className="row">
                <Link className="btn small" href={`/admin/journal?class=${c.id}`}>수업일지</Link>
                {isDirector && <form action={toggle}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={String(!c.is_active)} /><button className="btn ghost small">{c.is_active ? "운영 종료" : "다시 운영"}</button></form>}
              </div>
            </div>
          );
        })}
        {(classes ?? []).length === 0 && <p className="muted">아직 반이 없습니다</p>}
      </div>
      {isDirector && (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))" }}>
          <form action={addClass} className="card stack">
            <h2>새 반 만들기</h2>
            <label className="f">반 이름<input className="in" name="name" required placeholder="예: 중2 수학 A반" /></label>
            <div className="row">
              <label className="f">형태<select className="in" name="class_type"><option value="group">소수 그룹반</option><option value="individual">개별 진도</option></select></label>
              <label className="f">과정<select className="in" name="subject_id"><option value="">선택 안 함</option>{(subjects ?? []).map((s) => <option key={s.id} value={s.id}>{s.course_name} ({LEVEL[s.school_level]})</option>)}</select></label>
            </div>
            <label className="f">수업 시간<input className="in" name="schedule_note" placeholder="예: 월·수·금 18:00" /></label>
            <button className="btn">반 만들기</button>
          </form>
          <form action={addSubject} className="card stack">
            <h2>과정·단원 추가</h2>
            <p className="small muted" style={{ margin: 0 }}>수업일지에서 진도를 고를 때 쓰입니다. 교육과정이 바뀌어도 여기서 고치면 됩니다.</p>
            <div className="row">
              <label className="f">학교급<select className="in" name="school_level"><option value="elementary">초등부</option><option value="middle">중등부</option><option value="high">고등부</option></select></label>
              <label className="f">과정 이름<input className="in" name="course_name" required placeholder="예: 중3-1, 공통수학2" /></label>
            </div>
            <label className="f">단원 (한 줄에 하나씩)<textarea className="in" name="units" rows={4} placeholder={"제곱근과 실수\n다항식의 곱셈과 인수분해"} /></label>
            <button className="btn ghost">과정 추가</button>
          </form>
        </div>
      )}
    </>
  );
}
