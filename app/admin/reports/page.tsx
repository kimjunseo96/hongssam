import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { buildSummary } from "@/lib/report";
import { monthLabel, monthRange, prevMonthKST } from "@/lib/util";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ month?: string; error?: string }> }) {
  const sp = await searchParams;
  const ym = sp.month ?? prevMonthKST();
  const { sb } = await requireRole(["director", "teacher"]);
  const [{ data: students }, { data: reports }] = await Promise.all([
    sb.from("students").select("id, name, grade_label, status").neq("status", "left").order("grade_label").order("name"),
    sb.from("monthly_reports").select("id, student_id, status, version, sent_at").eq("report_month", monthRange(ym).start).order("version"),
  ]);
  const latest: Record<string, any> = {};
  (reports ?? []).forEach((r) => (latest[r.student_id] = r));
  const [y, m] = ym.split("-").map(Number);
  const shift = (d: number) => { const t = new Date(y, m - 1 + d, 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`; };

  async function createDrafts(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director", "teacher"]);
    const month = String(fd.get("month"));
    const ids = fd.getAll("sid").map(String);
    let lastId = "";
    for (const sid of ids) {
      const summary = await buildSummary(sb, sid, month);
      const { data, error } = await sb.from("monthly_reports").insert({ student_id: sid, report_month: monthRange(month).start, auto_summary: summary }).select("id").single();
      if (error) redirect(`/admin/reports?month=${month}&error=${encodeURIComponent(error.message)}`);
      lastId = data!.id;
    }
    revalidatePath("/admin/reports");
    if (ids.length === 1) redirect(`/admin/reports/${lastId}`);
  }

  const todo = (students ?? []).filter((s) => !latest[s.id]);
  return (
    <>
      <div className="p-top">
        <div><p className="p-sub">학생별로 따로 만들고, 원장이 검토·승인하면 그때 학부모와 학생에게 보입니다</p><h1>월간 보고서</h1></div>
        <div className="row"><Link className="btn ghost small" href={`/admin/reports?month=${shift(-1)}`}>◀</Link><b>{monthLabel(ym)}</b><Link className="btn ghost small" href={`/admin/reports?month=${shift(1)}`}>▶</Link></div>
      </div>
      {sp.error && <p className="err">{sp.error}</p>}
      <div className="row small">
        <span className="chip gray">작성 전 {todo.length}</span>
        <span className="chip warn">승인 대기 {Object.values(latest).filter((r) => r.status === "draft").length}</span>
        <span className="chip">발송 완료 {Object.values(latest).filter((r) => r.status === "sent").length}</span>
      </div>
      <div className="card tw">
        <table className="t">
          <thead><tr><th>학생</th><th>상태</th><th></th></tr></thead>
          <tbody>
            {(students ?? []).map((s) => {
              const r = latest[s.id];
              return (
                <tr key={s.id}>
                  <td>{s.name} <span className="muted small">{s.grade_label}</span></td>
                  <td>{!r ? <span className="chip gray">작성 전</span> : r.status === "draft" ? <span className="chip warn">{r.version > 1 ? "수정본 " : ""}승인 대기</span> : <span className="chip">발송 {r.sent_at?.slice(5, 10)}</span>}</td>
                  <td style={{ textAlign: "right" }}>
                    {r ? <Link className="btn ghost small" href={`/admin/reports/${r.id}`}>{r.status === "draft" ? "작성·검토" : "보기"}</Link>
                      : <form action={createDrafts}><input type="hidden" name="month" value={ym} /><input type="hidden" name="sid" value={s.id} /><button className="btn small">초안 만들기</button></form>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {todo.length > 1 && (
        <form action={createDrafts}>
          <input type="hidden" name="month" value={ym} />
          {todo.map((s) => <input key={s.id} type="hidden" name="sid" value={s.id} />)}
          <button className="btn ghost">작성 전 {todo.length}명 초안 한 번에 만들기</button>
        </form>
      )}
    </>
  );
}
