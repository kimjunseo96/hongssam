import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { buildSummary } from "@/lib/report";
import ReportView from "@/components/ReportView";
import { monthLabel } from "@/lib/util";

export default async function ReportDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { sb, profile } = await requireRole(["director", "teacher"]);
  const { data: r } = await sb.from("monthly_reports").select("*, students(id, name, grade_label)").eq("id", id).maybeSingle();
  if (!r) return <p className="err">보고서를 찾을 수 없습니다.</p>;
  const { data: links } = await sb.from("guardian_links").select("relation, active, profiles(display_name)").eq("student_id", r.student_id);
  const { data: st } = await sb.from("students").select("user_id").eq("id", r.student_id).maybeSingle();
  const back = `/admin/reports/${id}`;
  const missing = ["strengths", "improvements", "overall", "next_plan"].filter((k) => !(r as any)[k]?.trim());

  async function save(fd: FormData) {
    "use server";
    const { sb } = await requireRole(["director", "teacher"]);
    const { error } = await sb.from("monthly_reports").update({
      strengths: String(fd.get("strengths") ?? ""), improvements: String(fd.get("improvements") ?? ""),
      overall: String(fd.get("overall") ?? ""), next_plan: String(fd.get("next_plan") ?? ""),
    }).eq("id", id);
    if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);
    revalidatePath(back);
    redirect(`${back}?saved=1`);
  }
  async function refresh() {
    "use server";
    const { sb } = await requireRole(["director", "teacher"]);
    const { data } = await sb.from("monthly_reports").select("student_id, report_month").eq("id", id).single();
    const summary = await buildSummary(sb, data!.student_id, data!.report_month.slice(0, 7));
    await sb.from("monthly_reports").update({ auto_summary: summary }).eq("id", id);
    revalidatePath(back);
  }
  async function approve() {
    "use server";
    const { sb } = await requireRole(["director"]);
    const { error } = await sb.rpc("approve_and_send_report", { rid: id });
    if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);
    revalidatePath("/admin/reports");
    redirect(`${back}?saved=sent`);
  }
  async function revise() {
    "use server";
    const { sb } = await requireRole(["director"]);
    const { data, error } = await sb.rpc("create_report_revision", { rid: id });
    if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);
    redirect(`/admin/reports/${(data as any).id}`);
  }

  const field = (name: string, label: string, ph: string) => (
    <label className="f">{label}<textarea className="in" name={name} defaultValue={(r as any)[name] ?? ""} placeholder={ph} rows={3} /></label>
  );

  return (
    <>
      <div className="p-top">
        <div><p className="p-sub"><Link href={`/admin/reports?month=${r.report_month.slice(0, 7)}`}>월간 보고서</Link> › {monthLabel(r.report_month)}</p>
          <h1>{r.students?.name} <span className="muted" style={{ fontSize: 16, fontWeight: 400 }}>{r.students?.grade_label}</span></h1></div>
        {r.status === "draft" ? <span className="chip warn">검토 중 · 아직 발송 전</span> : <span className="chip">발송 완료 {r.sent_at?.slice(0, 10)}</span>}
      </div>
      {sp.error && <p className="err">{sp.error}</p>}
      {sp.saved === "1" && <p className="ok">저장했습니다.</p>}
      {sp.saved === "sent" && <p className="ok">승인·발송했습니다. 이제 연결된 보호자와 학생 화면에 보입니다. (문자 알림은 문자 업체 연결 후 자동 발송됩니다)</p>}

      <div className="grid" style={{ gridTemplateColumns: "minmax(0, 1.2fr) minmax(280px, 0.8fr)", alignItems: "start" }}>
        <div className="stack">
          {r.status === "draft" ? (
            <form action={save} className="card stack">
              <h2>원장 작성 칸 (4~7번)</h2>
              <p className="small muted" style={{ margin: 0 }}>1~3번은 수업일지와 성적에서 자동으로 채워집니다. 아래 미리보기에서 확인하세요.</p>
              {field("strengths", "4. 잘하고 있는 부분", "예: 기울기 개념을 정확히 이해하고, 풀이 과정을 끝까지 적는 습관이 자리 잡았습니다.")}
              {field("improvements", "5. 보완이 필요한 부분", "예: 그래프에서 값을 읽어 식으로 옮기는 문제에서 실수가 반복됩니다.")}
              {field("overall", "6. 원장 종합 의견", "")}
              {field("next_plan", "7. 다음 달 학습계획", "예: 일차함수의 활용 → 연립방정식과 그래프")}
              <div className="row"><button className="btn">임시 저장</button></div>
            </form>
          ) : null}
          <div className="card" style={{ background: "#F8F6EF" }}>
            <p className="small muted" style={{ margin: "0 0 8px" }}>학부모·학생 화면 미리보기</p>
            <ReportView report={r as any} studentName={r.students?.name ?? ""} />
          </div>
        </div>
        <aside className="stack" style={{ position: "sticky", top: 16 }}>
          <div className="card stack">
            <h2>발송 전 확인</h2>
            <p style={{ margin: 0 }}>{r.auto_summary?.lessons ? "✓" : "○"} 자동 항목 (수업 {r.auto_summary?.lessons ?? 0}회 기록)</p>
            <p style={{ margin: 0, color: missing.length ? "#8A5E36" : undefined }}>{missing.length ? `○ 원장 작성 칸 ${missing.length}개 비어 있음` : "✓ 원장 작성 칸 모두 작성"}</p>
            <p style={{ margin: 0 }}>✓ 비공개 메모는 보고서에 들어가지 않음</p>
            {r.status === "draft" && <form action={refresh}><button className="btn ghost small">자동 항목 다시 불러오기</button></form>}
          </div>
          <div className="card stack">
            <h2>받는 사람</h2>
            {(links ?? []).filter((l: any) => l.active).map((l: any, i) => <p key={i} style={{ margin: 0 }}>보호자 · {l.profiles?.display_name} ({l.relation})</p>)}
            {st?.user_id && <p style={{ margin: 0 }}>학생 본인</p>}
            {(links ?? []).length === 0 && !st?.user_id && <p className="small" style={{ margin: 0, color: "#8A5E36" }}>연결된 계정이 없습니다. 학생 상세에서 초대 링크를 보내 주세요.</p>}
            <p className="small muted" style={{ margin: 0 }}>이 사람들만 볼 수 있습니다</p>
          </div>
          {profile.role === "director" && r.status === "draft" && (
            <form action={approve}><button className="btn" style={{ width: "100%", height: 48 }} disabled={missing.length > 0}>승인하고 발송</button>
              {missing.length > 0 && <p className="small" style={{ color: "#8A5E36", textAlign: "center" }}>빈 칸을 채우고 저장하면 누를 수 있습니다</p>}</form>
          )}
          {profile.role === "director" && r.status === "sent" && (
            <form action={revise} className="card stack" style={{ background: "#F1EEE4" }}>
              <p className="small" style={{ margin: 0 }}><b>발송한 뒤 고칠 때</b> · 수정본을 만들어 고친 뒤 다시 승인합니다. 처음 보낸 내용도 기록에 남습니다.</p>
              <button className="btn ghost small">수정본 만들기</button>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}
