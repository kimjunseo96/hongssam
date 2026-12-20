import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import FamilyView from "@/components/FamilyView";

export default async function ParentHome({ searchParams }: { searchParams: Promise<{ child?: string; sent?: string }> }) {
  const sp = await searchParams;
  const { sb, profile } = await requireRole(["guardian"]);
  // RLS 때문에 연결된 자녀만 돌아온다
  const { data: kids } = await sb.from("students").select("id, name, grade_label").order("name");
  const child = (kids ?? []).find((k) => k.id === sp.child) ?? kids?.[0];

  async function ask(fd: FormData) {
    "use server";
    const { sb, user } = await requireRole(["guardian"]);
    const sid = String(fd.get("sid"));
    await sb.from("counseling_requests").insert({ student_id: sid, requested_by: user.id, topic: String(fd.get("topic")).trim(), preferred_date: String(fd.get("date") || "") || null });
    revalidatePath("/parent");
    redirect(`/parent?child=${sid}&sent=1`);
  }

  return (
    <>
      <p className="p-sub" style={{ margin: 0 }}>{profile.display_name}님, 안녕하세요</p>
      {(kids ?? []).length > 1 && (
        <div className="row">{(kids ?? []).map((k) => <Link key={k.id} href={`/parent?child=${k.id}`} className={`btn small ${k.id === child?.id ? "" : "ghost"}`}>{k.name}</Link>)}</div>
      )}
      {!child ? <p className="notice">연결된 자녀가 없습니다. 원장님께 문의해 주세요.</p> : (
        <>
          <h1 style={{ margin: 0, fontSize: 22 }}>{child.name} <span className="muted" style={{ fontSize: 15, fontWeight: 400 }}>{child.grade_label}</span></h1>
          <FamilyView sb={sb} studentId={child.id} base="/parent" forParent />
          <form action={ask} className="card stack">
            <h2 style={{ margin: 0 }}>상담 신청</h2>
            {sp.sent && <p className="ok">상담 신청을 보냈습니다. 원장님이 확인 후 연락드립니다.</p>}
            <input type="hidden" name="sid" value={child.id} />
            <label className="f">상담하고 싶은 내용<textarea className="in" name="topic" required rows={3} placeholder="예: 겨울방학 진도 계획이 궁금합니다" /></label>
            <label className="f">희망 날짜 (선택)<input className="in" type="date" name="date" /></label>
            <button className="btn">상담 신청하기</button>
          </form>
          <p className="small muted" style={{ textAlign: "center" }}>우리 아이 기록만 보입니다 · 다른 학생의 정보는 볼 수 없습니다</p>
        </>
      )}
    </>
  );
}
