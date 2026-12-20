import { ATT, HW, monthLabel, shortDate } from "@/lib/util";
import type { Summary } from "@/lib/report";

type Report = { report_month: string; status: string; version: number; sent_at?: string | null; auto_summary: Summary | null; strengths: string | null; improvements: string | null; overall: string | null; next_plan: string | null; sent_snapshot?: any };

/** 월간 학습보고서 7개 항목. 발송된 보고서는 승인 순간의 내용(스냅샷)을 보여 준다. */
export default function ReportView({ report, studentName }: { report: Report; studentName: string }) {
  const src = report.status === "sent" && report.sent_snapshot ? report.sent_snapshot : report;
  const s: Summary | null = src.auto_summary;
  const empty = <span className="muted">이번 달 기록 없음</span>;
  const box = (n: number, title: string, body: React.ReactNode) => (
    <section className="card" style={{ padding: "14px 16px" }}>
      <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>{n}. {title}</h3>
      <div style={{ fontSize: 15 }}>{body}</div>
    </section>
  );
  const text = (t: string | null) => (t && t.trim() ? <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{t}</p> : empty);
  return (
    <div className="stack">
      <div>
        <p className="p-sub">{monthLabel(report.report_month)} 학습보고서{report.version > 1 ? ` · 수정본 ${report.version}` : ""}{report.sent_at ? ` · ${report.sent_at.slice(0, 10)} 발송` : ""}</p>
        <h2 style={{ margin: 0, fontSize: 20 }}>{studentName}</h2>
      </div>
      {box(1, "이번 달 학습 내용", s && s.units.length ? <p style={{ margin: 0 }}>{s.units.join(" → ")}</p> : empty)}
      {box(2, "학습 진도 및 과제 수행", s && s.lessons ? (
        <>
          <p style={{ margin: 0 }}>수업 {s.lessons}회 · {Object.entries(s.attendance).map(([k, v]) => `${ATT[k] ?? k} ${v}`).join(" · ")}</p>
          <p style={{ margin: 0 }}>과제 {Object.entries(s.homework).map(([k, v]) => `${HW[k] ?? k} ${v}`).join(" · ") || "기록 없음"}</p>
          {s.notes.length > 0 && <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 14 }} className="muted">{s.notes.map((n) => <li key={n.date + n.note}>{shortDate(n.date)} {n.note}</li>)}</ul>}
        </>
      ) : empty)}
      {box(3, "평가 결과", s && s.scores.length ? (
        <>
          {s.scores.map((x) => <p key={x.title + x.date} style={{ margin: 0 }}>{shortDate(x.date)} {x.title}: <b>{x.score ?? "-"}</b>/{x.max}{x.avg != null ? <span className="muted"> · 반 평균 {x.avg}</span> : null}{x.cause ? <span className="muted"> · {x.cause}</span> : null}</p>)}
          {s.prevScore && <p className="small muted" style={{ margin: "4px 0 0" }}>지난달 마지막 평가: {s.prevScore.title} {s.prevScore.score ?? "-"}점</p>}
          {Object.keys(s.errorTags).length > 0 && <p className="small" style={{ margin: "4px 0 0" }}>자주 나온 오답 유형: {Object.entries(s.errorTags).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}회`).join(" · ")}</p>}
        </>
      ) : empty)}
      {box(4, "잘하고 있는 부분", text(src.strengths))}
      {box(5, "보완이 필요한 부분", text(src.improvements))}
      {box(6, "원장 종합 의견", text(src.overall))}
      {box(7, "다음 달 학습계획", text(src.next_plan))}
    </div>
  );
}
