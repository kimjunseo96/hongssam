import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { todayKST, ATT, HW } from "@/lib/util";

export default async function JournalPage({ searchParams }: { searchParams: Promise<{ class?: string; date?: string; saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const { sb } = await requireRole(["director", "teacher"]);
  const date = sp.date ?? todayKST();
  const { data: classes } = await sb.from("classes").select("id, name, class_type, subject_id").eq("is_active", true).order("name");
  const classId = sp.class ?? classes?.[0]?.id;
  const cls = (classes ?? []).find((c) => c.id === classId);

  let members: any[] = [], units: any[] = [], existing: Record<string, any> = {}, lessonId: string | null = null, recent: any[] = [];
  if (cls) {
    const [{ data: m }, { data: u }, { data: les }, { data: rl }] = await Promise.all([
      sb.from("class_members").select("student_id, left_on, students(id, name, grade_label, status)").eq("class_id", cls.id),
      cls.subject_id ? sb.from("units").select("id, title").eq("subject_id", cls.subject_id).order("sort_order") : sb.from("units").select("id, title, subjects(course_name)").order("subject_id").order("sort_order"),
      sb.from("lessons").select("id").eq("class_id", cls.id).eq("lesson_date", date).maybeSingle(),
      sb.from("lessons").select("lesson_date").eq("class_id", cls.id).order("lesson_date", { ascending: false }).limit(6),
    ]);
    members = (m ?? []).filter((x: any) => !x.left_on && x.students?.status !== "left").map((x: any) => x.students);
    units = u ?? [];
    recent = rl ?? [];
    if (les) {
      lessonId = les.id;
      const { data: recs } = await sb.from("lesson_records").select("*").eq("lesson_id", les.id);
      (recs ?? []).forEach((r) => (existing[r.student_id] = r));
    }
  }

  async function save(fd: FormData) {
    "use server";
    const { sb, user } = await requireRole(["director", "teacher"]);
    const cid = String(fd.get("class_id")), d = String(fd.get("date"));
    let { data: les } = await sb.from("lessons").select("id").eq("class_id", cid).eq("lesson_date", d).maybeSingle();
    if (!les) {
      const r = await sb.from("lessons").insert({ class_id: cid, lesson_date: d, created_by: user.id }).select("id").single();
      if (r.error) redirect(`/admin/journal?class=${cid}&date=${d}&error=${encodeURIComponent(r.error.message)}`);
      les = r.data;
    }
    const ids = fd.getAll("sid").map(String);
    const commonUnit = Number(fd.get("unit_all")) || null;
    const commonPages = String(fd.get("pages_all") ?? "").trim() || null;
    const rows = ids.map((sid) => ({
      lesson_id: les!.id, student_id: sid,
      attendance: String(fd.get(`att_${sid}`) || "present"),
      homework_status: String(fd.get(`hw_${sid}`) || "none"),
      attitude: Number(fd.get(`atd_${sid}`)) || null,
      unit_id: Number(fd.get(`unit_${sid}`)) || commonUnit,
      textbook_pages: String(fd.get(`pages_${sid}`) ?? "").trim() || commonPages,
      public_note: String(fd.get(`note_${sid}`) ?? "").trim() || null,
    }));
    const { error } = await sb.from("lesson_records").upsert(rows, { onConflict: "lesson_id,student_id" });
    if (error) redirect(`/admin/journal?class=${cid}&date=${d}&error=${encodeURIComponent(error.message)}`);
    const memos = ids.map((sid) => ({ sid, body: String(fd.get(`memo_${sid}`) ?? "").trim() })).filter((x) => x.body);
    if (memos.length) await sb.from("staff_notes").insert(memos.map((x) => ({ student_id: x.sid, note_type: "lesson", body: `[${d}] ${x.body}`, created_by: user.id })));
    revalidatePath("/admin/journal");
    redirect(`/admin/journal?class=${cid}&date=${d}&saved=1`);
  }

  const opt = (o: Record<string, string>, name: string, val?: string) => (
    <select className="in" name={name} defaultValue={val}>{Object.entries(o).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
  );

  return (
    <>
      <div className="p-top"><div><p className="p-sub">수업이 끝난 뒤 언제든 작성하세요. 오늘 못 쓰면 날짜를 바꿔 다음 날 써도 됩니다.</p><h1>수업일지</h1></div></div>
      <form className="card row" method="get">
        <label className="f">반<select className="in" name="class" defaultValue={classId}>{(classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="f">날짜<input className="in" type="date" name="date" defaultValue={date} /></label>
        <button className="btn ghost" style={{ alignSelf: "flex-end" }}>불러오기</button>
        {recent.length > 0 && <span className="small muted" style={{ alignSelf: "flex-end" }}>최근 작성: {recent.map((r) => <Link key={r.lesson_date} href={`/admin/journal?class=${classId}&date=${r.lesson_date}`} style={{ marginRight: 6 }}>{r.lesson_date.slice(5)}</Link>)}</span>}
      </form>
      {sp.saved && <p className="ok">저장했습니다. 학부모·학생 화면에는 실선 칸 내용만 보이고, 점선 칸 메모는 보이지 않습니다.</p>}
      {sp.error && <p className="err">{sp.error}</p>}
      {!cls && <p className="notice">먼저 <Link href="/admin/classes">반 관리</Link>에서 반을 만들어 주세요.</p>}
      {cls && (
        <form action={save} className="stack">
          <input type="hidden" name="class_id" value={cls.id} /><input type="hidden" name="date" value={date} />
          <div className="card row">
            <b>{cls.name} · {date}</b> {lessonId ? <span className="chip">작성됨 · 고쳐서 다시 저장 가능</span> : <span className="chip warn">아직 작성 전</span>}
            <label className="f" style={{ marginLeft: "auto" }}>반 공통 진도<select className="in" name="unit_all" defaultValue=""><option value="">선택</option>{units.map((u: any) => <option key={u.id} value={u.id}>{u.subjects?.course_name ? `${u.subjects.course_name} · ` : ""}{u.title}</option>)}</select></label>
            <label className="f">교재 쪽수<input className="in" name="pages_all" placeholder="예: 42~45쪽" style={{ width: 130 }} /></label>
          </div>
          <p className="small muted" style={{ margin: 0 }}>실선 칸 = 학부모·학생에게 공개 · 점선 칸 🔒 = 원장·강사만 봄</p>
          {members.map((st: any) => {
            const r = existing[st.id] ?? {};
            return (
              <div key={st.id} className="card stack">
                <input type="hidden" name="sid" value={st.id} />
                <div className="row"><b style={{ minWidth: 110 }}>{st.name} <span className="muted small">{st.grade_label}</span></b>
                  <label className="f">출결{opt(ATT, `att_${st.id}`, r.attendance ?? "present")}</label>
                  <label className="f">과제{opt(HW, `hw_${st.id}`, r.homework_status ?? "done")}</label>
                  <label className="f">태도{opt({ "3": "좋음", "2": "보통", "1": "아쉬움" }, `atd_${st.id}`, String(r.attitude ?? 2))}</label>
                  <label className="f">개별 진도<select className="in" name={`unit_${st.id}`} defaultValue={r.unit_id ?? ""}><option value="">반 공통</option>{units.map((u: any) => <option key={u.id} value={u.id}>{u.title}</option>)}</select></label>
                  <label className="f">쪽수<input className="in" name={`pages_${st.id}`} defaultValue={r.textbook_pages ?? ""} style={{ width: 110 }} /></label>
                </div>
                <label className="f">한 줄 피드백 (학부모에게 보임)<input className="in" name={`note_${st.id}`} defaultValue={r.public_note ?? ""} placeholder="예: 기울기 개념을 스스로 설명했어요" /></label>
                <label className="f note-private" style={{ padding: "8px 10px" }}>🔒 비공개 메모 (원장·강사만, 선택)<input className="in" name={`memo_${st.id}`} placeholder="저장하면 학생 상세의 비공개 메모에 쌓입니다" /></label>
              </div>
            );
          })}
          {members.length === 0 && <p className="notice">이 반에 학생이 없습니다. 학생 상세 화면에서 반에 넣어 주세요.</p>}
          {members.length > 0 && <button className="btn" style={{ height: 48, position: "sticky", bottom: 12 }}>수업일지 저장</button>}
        </form>
      )}
    </>
  );
}
