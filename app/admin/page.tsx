import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { LEVEL, todayKST, prevMonthKST, monthRange, monthLabel, shortDate } from "@/lib/util";

export default async function AdminHome() {
  const { sb, profile } = await requireRole(["director", "teacher"]);
  const today = todayKST();
  const pm = prevMonthKST();
  const [{ data: students }, { data: classes }, { data: todayLessons }, { data: reports }, { data: recent }, { data: notes }] = await Promise.all([
    sb.from("students").select("id, school_level, status").eq("status", "active"),
    sb.from("classes").select("id, name, schedule_note").eq("is_active", true).order("name"),
    sb.from("lessons").select("id, class_id").eq("lesson_date", today),
    sb.from("monthly_reports").select("id, student_id, status").eq("report_month", monthRange(pm).start),
    sb.from("assessments").select("id, title, taken_on, kind, class_id").order("taken_on", { ascending: false }).limit(5),
    sb.from("staff_notes").select("id, body, created_at, student_id, students(name)").order("created_at", { ascending: false }).limit(5),
  ]);
  const act = students ?? [];
  const byLevel = (l: string) => act.filter((s) => s.school_level === l).length;
  const written = new Set((todayLessons ?? []).map((l) => l.class_id));
  const draft = (reports ?? []).filter((r) => r.status === "draft").length;
  const sent = (reports ?? []).filter((r) => r.status === "sent").length;
  const notStarted = Math.max(0, act.length - (reports ?? []).length);

  return (
    <>
      <div className="p-top">
        <div>
          <p className="p-sub">{today} · {profile.display_name}님</p>
          <h1>대시보드</h1>
        </div>
        <Link className="btn" href="/admin/journal">오늘 수업일지 쓰기</Link>
      </div>

      <div className="grid">
        <div className="card"><p className="muted small" style={{ margin: 0 }}>재원생</p><p className="metric">{act.length}명</p>
          <p className="small muted" style={{ margin: 0 }}>{Object.entries(LEVEL).map(([k, v]) => `${v} ${byLevel(k)}`).join(" · ")}</p></div>
        <div className="card"><p className="muted small" style={{ margin: 0 }}>오늘 수업일지</p><p className="metric">{written.size} / {(classes ?? []).length}반</p>
          <p className="small muted" style={{ margin: 0 }}>작성한 반 / 운영 중인 반</p></div>
        <div className="card"><p className="muted small" style={{ margin: 0 }}>{monthLabel(pm)} 보고서</p><p className="metric">{sent}건 발송</p>
          <p className="small muted" style={{ margin: 0 }}>승인 대기 {draft} · 작성 전 {notStarted}</p></div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        <div className="card">
          <h2>오늘 할 일</h2>
          <ul className="stack" style={{ margin: 0, paddingLeft: 18 }}>
            {(classes ?? []).filter((c) => !written.has(c.id)).map((c) => (
              <li key={c.id}><Link href={`/admin/journal?class=${c.id}`}>{c.name}</Link> 수업일지 <span className="muted small">{c.schedule_note}</span></li>
            ))}
            {draft > 0 && <li><Link href={`/admin/reports?month=${pm}`}>{monthLabel(pm)} 보고서 {draft}건 승인 대기</Link></li>}
            {notStarted > 0 && <li><Link href={`/admin/reports?month=${pm}`}>{monthLabel(pm)} 보고서 {notStarted}명 작성 전</Link></li>}
            {(classes ?? []).length === 0 && <li><Link href="/admin/classes">먼저 반을 만들어 주세요</Link></li>}
          </ul>
        </div>
        <div className="card">
          <h2>최근 평가</h2>
          <table className="t"><tbody>
            {(recent ?? []).map((a) => (
              <tr key={a.id}><td>{shortDate(a.taken_on)}</td><td><Link href={`/admin/scores?a=${a.id}`}>{a.title}</Link></td></tr>
            ))}
            {(recent ?? []).length === 0 && <tr><td className="muted">아직 평가 기록이 없습니다</td></tr>}
          </tbody></table>
        </div>
        <div className="card note-private">
          <h2>🔒 최근 비공개 메모 <span className="small muted" style={{ fontWeight: 400 }}>학부모·학생에게 보이지 않음</span></h2>
          <ul className="stack" style={{ margin: 0, paddingLeft: 18 }}>
            {(notes ?? []).map((n: any) => (
              <li key={n.id}><Link href={`/admin/students/${n.student_id}`}>{n.students?.name}</Link> · {n.body}</li>
            ))}
            {(notes ?? []).length === 0 && <li className="muted">메모가 없습니다</li>}
          </ul>
        </div>
      </div>
    </>
  );
}
