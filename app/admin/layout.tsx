import "../portal.css";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "관리자 | 홍쌤 수학" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole(["director", "teacher"]);
  const menu: [string, string][] = [
    ["/admin", "대시보드"],
    ["/admin/students", "학생·보호자"],
    ["/admin/classes", "반 관리"],
    ["/admin/journal", "수업일지"],
    ["/admin/scores", "평가·성적"],
    ["/admin/reports", "월간 보고서"],
    ["/admin/notices", "공지·상담"],
  ];
  return (
    <div className="p-root">
      <div className="p-shell">
        <aside className="p-side">
          <p className="p-brand"><b>홍쌤</b><span>관리자</span></p>
          <nav aria-label="관리자 메뉴">
            {menu.map(([href, label]) => (
              <Link key={href} href={href}>{label}</Link>
            ))}
          </nav>
          <div style={{ marginTop: 24, padding: "0 12px", fontSize: 13, color: "#C9D4CD" }}>
            <p style={{ margin: "0 0 6px" }}>{profile.display_name} · {profile.role === "director" ? "원장" : "강사"}</p>
            <div style={{ color: "#F8F6EF" }}><LogoutButton className="" /></div>
          </div>
        </aside>
        <main className="p-main">{children}</main>
      </div>
    </div>
  );
}
