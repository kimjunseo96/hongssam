import { requireRole } from "@/lib/auth";
import FamilyView from "@/components/FamilyView";

export default async function StudentHome() {
  const { sb, user } = await requireRole(["student"]);
  const { data: me } = await sb.from("students").select("id, name, grade_label").eq("user_id", user.id).maybeSingle();
  if (!me) return <p className="notice">학생 정보가 연결되지 않았습니다. 원장님께 문의해 주세요.</p>;
  return (
    <>
      <h1 style={{ margin: 0, fontSize: 22 }}>{me.name}, 오늘도 한 걸음 <span className="muted" style={{ fontSize: 15, fontWeight: 400 }}>{me.grade_label}</span></h1>
      <FamilyView sb={sb} studentId={me.id} base="/student" forParent={false} />
      <p className="small muted" style={{ textAlign: "center" }}>내 기록만 보입니다 · 다른 친구의 점수나 기록은 볼 수 없어요</p>
    </>
  );
}
