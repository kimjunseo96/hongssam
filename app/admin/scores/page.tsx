import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { KIND, ERROR_TAGS, todayKST, shortDate } from "@/lib/util";

export default async function ScoresPage({ searchParams }: { searchParams: Promise<{ a?: string; new?: string; error?: string; saved?: string }> }) {
  const sp = await searchParams;
  const { sb } = await requireRole(["director", "teacher"]);
  const [{ data: list }, { data: classes }] = await Promise.all([
    sb.from("assessments").select("id, title, kind, taken_on, max_score, classes(name)").order("taken_on", { ascending: false }).limit(40),
    sb.from("classes").select("id, name").eq("is_active", true).order("name"),
  ]);

  // 편집할 평가 또는 새 평가 대상 반
  let target: any = null, students: any[] = [], scoreMap: Record<string, any> = {}, tagMap: Record<string, string[]> = {}, avg: number | null = null;
  if (sp.a) {
    const { data } = await sb.from("assessments").select("id, title, kind, taken_on, max_score, class_id, classes(name)").eq("id", sp.a).maybeSingle();
    target = data;
  }
  const classId = target?.class_id ?? sp.new;
  if (classId) {
    const { data: m } = await sb.from("class_members").select("left_on, students(id, name, grade_label, status)").eq("class_id", classId);
    students = (m ?? []).filter((x: any) => !x.left_on && x.students?.status !== "left").map((x: any) => x.students);
  }
  if (target) {
    const [{ data: sc }, { data: tg }, { data: av }] = await Promise.all([
      sb.from("scores").select("*, students(id, name, grade_label)").eq("assessment_id", target.id),
      sb.from("error_tags").select("student_id, tag").eq("assessment_id", target.id),
      sb.rpc("class_average", { aid: target.id }),
    ]);
    (sc ?? []).forEach((s: any) => { scoreMap[s.student_id] = s; if (!students.find((x) => x.id === s.student_id)) students.push(s.students); });
    (tg ?? []).forEach((t: any) => (tagMap[t.student_id] = [...(tagMap[t.student_id] ?? []), t.tag]));
    avg = av as number | null;
  }

  async function save(fd: FormData) {
    "use server";
    const { sb, user } = await requireRole(["director", "teacher"]);
    let aid = String(fd.get("aid") || "");
    const back = (q: string) => redirect(`/admin/scores?${q}`);
    if (!aid) {
      const r = await sb.from("assessments").insert({
        class_id: String(fd.get("class_id")), kind: String(fd.get("kind")), title: String(fd.get("title")).trim(),
        taken_on: String(fd.get("taken_on")), max_score: Number(fd.get("max_score")) || 100, created_by: user.id,
      }).select("id").single();
      if (r.error) back(`new=${fd.get("class_id")}&error=${encodeURIComponent(r.error.message)}`);
      aid = r.data!.id;
    }
    const ids = fd.getAll("sid").map(String);
    const rows = ids.filter((sid) => String(fd.get(`score_${sid}`) ?? "") !== "").map((sid) => ({
      assessment_id: aid, student_id: sid, score: Number(fd.get(`score_${sid}`)),
      grade_label: String(fd.get(`grade_${sid}`) ?? "").trim() || null,
      cause_note: String(fd.get(`cause_${sid}`) ?? "").trim() || null,
    }));
    if (rows.length) {
      const { error } = await sb.from("scores").upsert(rows, { onConflict: "assessment_id,student_id" });
      if (error) back(`a=${aid}&error=${encodeURIComponent(error.message)}`);
    }
    await sb.from("error_tags").delete().eq("assessment_id", aid);
    const tags = ids.flatMap((sid) => fd.getAll(`tag_${sid}`).map((t) => ({ student_id: sid, assessment_id: aid, tag: String(t) })));
    if (tags.length) await sb.from("error_tags").insert(tags);
    revalidatePath("/admin/scores");
    back(`a=${aid}&saved=1`);
  }

  return (
    <>
      <div className="p-top"><div><p className="p-sub">점수와 함께 점수가 바뀐 이유와 오답 유형을 남기면 월간 보고서에 그대로 쓰입니다</p><h1>평가·성적</h1></div>
        <form method="get" className="row"><select className="in" name="new" required defaultValue="">{[<option key="x" value="" disabled>반 선택</option>, ...(classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)]}</select><button className="btn">새 평가 입력</button></form>
      </div>
      {sp.error && <p className="err">{sp.error}</p>}
      {sp.saved && <p className="ok">저장했습니다.</p>}
      <div className="grid" style={{ gridTemplateColumns: "minmax(240px, 300px) minmax(0, 1fr)", alignItems: "start" }}>
        <div className="card">
          <h2>평가 목록</h2>
          <table className="t"><tbody>
            {(list ?? []).map((a: any) => (
              <tr key={a.id} style={{ background: a.id === target?.id ? "#F1EEE4" : undefined }}>
                <td className="small">{shortDate(a.taken_on)}</td>
                <td><Link href={`/admin/scores?a=${a.id}`}>{a.title}</Link><br /><span className="small muted">{a.classes?.name} · {KIND[a.kind]}</span></td>
              </tr>
            ))}
            {(list ?? []).length === 0 && <tr><td className="muted">아직 평가가 없습니다</td></tr>}
          </tbody></table>
        </div>
        {(target || sp.new) ? (
          <form action={save} className="card stack">
            <input type="hidden" name="aid" value={target?.id ?? ""} /><input type="hidden" name="class_id" value={classId ?? ""} />
            {target ? (
              <h2>{target.title} <span className="small muted" style={{ fontWeight: 400 }}>{target.classes?.name} · {KIND[target.kind]} · {target.taken_on} · 만점 {target.max_score}{avg != null ? ` · 반 평균 ${avg}` : ""}</span></h2>
            ) : (
              <div className="row" style={{ alignItems: "flex-end" }}>
                <label className="f">평가 이름<input className="in" name="title" required placeholder="예: 단원평가 4회" /></label>
                <label className="f">종류<select className="in" name="kind" defaultValue="unit">{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label className="f">날짜<input className="in" type="date" name="taken_on" defaultValue={todayKST()} required /></label>
                <label className="f">만점<input className="in" type="number" name="max_score" defaultValue={100} style={{ width: 90 }} /></label>
              </div>
            )}
            <div className="tw"><table className="t">
              <thead><tr><th>학생</th><th>점수</th><th>등급·성취도</th><th>오답 유형</th><th>점수 변화 원인 (학부모에게 보임)</th></tr></thead>
              <tbody>
                {students.map((st: any) => {
                  const s = scoreMap[st.id] ?? {};
                  return (
                    <tr key={st.id}>
                      <td><input type="hidden" name="sid" value={st.id} />{st.name}</td>
                      <td><input className="in" name={`score_${st.id}`} type="number" step="0.1" defaultValue={s.score ?? ""} style={{ width: 80 }} /></td>
                      <td><input className="in" name={`grade_${st.id}`} defaultValue={s.grade_label ?? ""} style={{ width: 80 }} /></td>
                      <td className="small">{ERROR_TAGS.map((t) => <label key={t} style={{ display: "inline-flex", gap: 3, marginRight: 8, whiteSpace: "nowrap" }}><input type="checkbox" name={`tag_${st.id}`} value={t} defaultChecked={(tagMap[st.id] ?? []).includes(t)} />{t}</label>)}</td>
                      <td><input className="in" name={`cause_${st.id}`} defaultValue={s.cause_note ?? ""} style={{ minWidth: 200 }} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
            {students.length === 0 && <p className="muted">이 반에 학생이 없습니다</p>}
            <p className="small muted" style={{ margin: 0 }}>반 평균은 응시 5명 이상일 때만 학부모 화면에 보입니다.</p>
            <button className="btn" style={{ alignSelf: "flex-start" }}>저장</button>
          </form>
        ) : <div className="card muted">왼쪽에서 평가를 고르거나, 위에서 반을 골라 새 평가를 입력하세요.</div>}
      </div>
    </>
  );
}
