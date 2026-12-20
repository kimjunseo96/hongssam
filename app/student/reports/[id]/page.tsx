import Link from "next/link";
import { requireRole } from "@/lib/auth";
import ReportView from "@/components/ReportView";

export default async function StudentReport({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { sb } = await requireRole(["student"]);
  const { data: r } = await sb.from("monthly_reports").select("*, students(name, grade_label)").eq("id", id).eq("status", "sent").maybeSingle();
  if (!r) return <p className="err">보고서를 찾을 수 없습니다.</p>;
  return (
    <>
      <Link href="/student" className="small">← 돌아가기</Link>
      <ReportView report={r as any} studentName={r.students?.name ?? ""} />
    </>
  );
}
