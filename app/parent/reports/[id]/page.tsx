import Link from "next/link";
import { requireRole } from "@/lib/auth";
import ReportView from "@/components/ReportView";

export default async function ParentReport({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { sb } = await requireRole(["guardian"]);
  const { data: r } = await sb.from("monthly_reports").select("*, students(name, grade_label)").eq("id", id).eq("status", "sent").maybeSingle();
  if (!r) return <p className="err">보고서를 찾을 수 없습니다.</p>;
  return (
    <>
      <Link href={`/parent?child=${r.student_id}`} className="small">← 돌아가기</Link>
      <ReportView report={r as any} studentName={`${r.students?.name ?? ""} (${r.students?.grade_label ?? ""})`} />
      <p className="small muted" style={{ textAlign: "center" }}>원장 홍효진이 검토·승인한 보고서입니다 · 인쇄: 브라우저 메뉴의 인쇄 또는 PDF 저장</p>
    </>
  );
}
