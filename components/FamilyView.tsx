import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ATT, HW, monthLabel, shortDate, thisMonthKST, monthRange } from "@/lib/util";

/** 학부모·학생 화면 공통: 한 학생의 공개용 기록만 보여 준다(DB가 권한을 다시 확인함) */
export default async function FamilyView({ sb, studentId, base, forParent }: { sb: SupabaseClient; studentId: string; base: string; forParent: boolean }) {
  const { start } = monthRange(thisMonthKST());
  const [{ data: recs }, { data: scores }, { data: reports }, { data: notices }, { data: tags }] = await Promise.all([
    sb.from("lesson_records").select("id, attendance, homework_status, public_note, textbook_pages, units(title), lessons!inner(lesson_date, classes(name))").eq("student_id", studentId).limit(1000),
    sb.from("scores").select("score, cause_note, assessments(id, title, taken_on, max_score)").eq("student_id", studentId),
    sb.from("monthly_reports").select("id, report_month, version, sent_at").eq("student_id", studentId).eq("status", "sent").order("report_month", { ascending: false }).order("version", { ascending: false }),
    sb.from("announcements").select("id, title, body, published_at").order("published_at", { ascending: false }).limit(5),
    sb.from("error_tags").select("tag").eq("student_id", studentId),
  ]);
  const r = (recs ?? []).sort((a: any, b: any) => b.lessons.lesson_date.localeCompare(a.lessons.lesson_date));
  const month = r.filter((x: any) => x.lessons.lesson_date >= start);
  const present = month.filter((x: any) => x.attendance && x.attendance !== "absent").length;
  const hwAll = month.filter((x: any) => x.homework_status && x.homework_status !== "none");
  const hwDone = hwAll.filter((x: any) => x.homework_status === "done").length;
  const sc = (scores ?? []).filter((s: any) => s.assessments).sort((a: any, b: any) => a.assessments.taken_on.localeCompare(b.assessments.taken_on));
  const lastSc = sc[sc.length - 1] as any;
  const seen = new Set<string>();
  const reps = (reports ?? []).filter((x) => (seen.has(x.report_month) ? false : (seen.add(x.report_month), true)));
  const newest = reps[0];
  const tagCount: Record<string, number> = {};
  (tags ?? []).forEach((t: any) => (tagCount[t.tag] = (tagCount[t.tag] ?? 0) + 1));
  const maxScore = Math.max(100, ...sc.map((s: any) => Number(s.assessments.max_score)));

  return (
    <>
      {newest && newest.sent_at && Date.now() - new Date(newest.sent_at).getTime() < 14 * 864e5 && (
        <Link href={`${base}/reports/${newest.id}`} className="card" style={{ textDecoration: "none", background: "#2F4F3E", color: "#F8F6EF", display: "flex", justifyContent: "space-between" }}>
          <span><b style={{ color: "#F8F6EF" }}>새 학습보고서</b><br /><span style={{ color: "#D7DFD9", fontSize: 14 }}>{monthLabel(newest.report_month)} 보고서가 도착했어요</span></span><span style={{ color: "#F8F6EF" }}>보기 →</span>
        </Link>
      )}
      <div className="grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
        <div className="card" style={{ padding: 12 }}><p className="small muted" style={{ margin: 0 }}>이번 달 출석</p><p className="metric" style={{ fontSize: 22 }}>{month.length ? `${present}/${month.length}` : "-"}</p></div>
        <div className="card" style={{ padding: 12 }}><p className="small muted" style={{ margin: 0 }}>과제 완료</p><p className="metric" style={{ fontSize: 22 }}>{hwAll.length ? `${hwDone}/${hwAll.length}` : "-"}</p></div>
        <div className="card" style={{ padding: 12 }}><p className="small muted" style={{ margin: 0 }}>최근 평가</p><p className="metric" style={{ fontSize: 22 }}>{lastSc ? `${lastSc.score ?? "-"}점` : "-"}</p></div>
      </div>

      <section className="card stack">
        <h2 style={{ margin: 0 }}>최근 수업</h2>
        {r.slice(0, 5).map((x: any) => (
          <div key={x.id} style={{ borderLeft: "2px solid #2F4F3E", paddingLeft: 12 }}>
            <p className="small muted" style={{ margin: 0 }}>{shortDate(x.lessons.lesson_date)} · {x.lessons.classes?.name} · {ATT[x.attendance] ?? "-"} · 과제 {HW[x.homework_status] ?? "-"}</p>
            <p style={{ margin: 0, fontWeight: 500 }}>{x.units?.title ?? "진도 기록 없음"} {x.textbook_pages ?? ""}</p>
            {x.public_note && <p style={{ margin: 0, fontSize: 14 }}>선생님 한마디: {x.public_note}</p>}
          </div>
        ))}
        {r.length === 0 && <p className="muted" style={{ margin: 0 }}>아직 수업 기록이 없습니다</p>}
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0 }}>{forParent ? "점수 변화" : "내 점수 변화"}</h2>
        {sc.length > 0 ? (
          <div role="img" aria-label={sc.map((s: any) => `${s.assessments.title} ${s.score}점`).join(", ")} style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 130, borderBottom: "1px solid #E2DED1", padding: "0 4px" }}>
            {sc.slice(-6).map((s: any, i: number, arr: any[]) => (
              <div key={s.assessments.id} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <span className="small" style={{ fontWeight: i === arr.length - 1 ? 700 : 400 }}>{s.score ?? "-"}</span>
                <div style={{ width: "100%", maxWidth: 40, height: `${(Number(s.score ?? 0) / maxScore) * 95}px`, background: i === arr.length - 1 ? "#2F4F3E" : "#9FB0A5", borderRadius: "6px 6px 0 0" }} />
              </div>
            ))}
          </div>
        ) : <p className="muted" style={{ margin: 0 }}>아직 평가 기록이 없습니다</p>}
        {sc.length > 0 && <div style={{ display: "flex", gap: 10, padding: "0 4px" }}>{sc.slice(-6).map((s: any) => <span key={s.assessments.id} className="small muted" style={{ flex: 1, textAlign: "center" }}>{shortDate(s.assessments.taken_on)}</span>)}</div>}
        {lastSc?.cause_note && <p className="small" style={{ margin: 0 }}>지도 의견: {lastSc.cause_note}</p>}
        {Object.keys(tagCount).length > 0 && <p className="small" style={{ margin: 0 }}>{forParent ? "자주 틀린 유형" : "내 오답 노트"}: {Object.entries(tagCount).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}회`).join(" · ")}</p>}
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0 }}>월간 학습보고서</h2>
        {reps.map((x) => <Link key={x.id} href={`${base}/reports/${x.id}`} className="row" style={{ justifyContent: "space-between", textDecoration: "none" }}><span>{monthLabel(x.report_month)} 보고서{x.version > 1 ? " (수정됨)" : ""}</span><span>→</span></Link>)}
        {reps.length === 0 && <p className="muted" style={{ margin: 0 }}>원장님이 승인한 보고서가 매달 초 이곳에 도착합니다</p>}
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0 }}>공지</h2>
        {(notices ?? []).map((n) => <div key={n.id}><p style={{ margin: 0, fontWeight: 500 }}>{n.title} <span className="small muted">{n.published_at.slice(5, 10)}</span></p><p className="small muted" style={{ margin: 0 }}>{n.body}</p></div>)}
        {(notices ?? []).length === 0 && <p className="muted" style={{ margin: 0 }}>공지가 없습니다</p>}
      </section>
    </>
  );
}
