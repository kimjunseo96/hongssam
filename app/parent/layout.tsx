import "../portal.css";
import { requireRole } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "학부모 | 홍쌤 수학" };

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["guardian"]);
  return (
    <div className="p-root">
      <header className="m-head"><div>
        <a href="/parent" style={{ textDecoration: "none", display: "flex", alignItems: "baseline", gap: 6 }}><b style={{ fontFamily: "'Noto Serif KR', serif", fontSize: 20 }}>홍쌤</b><span style={{ fontSize: 12, color: "#C9D4CD" }}>학부모</span></a>
        <LogoutButton className="" />
      </div></header>
      <main className="m-wrap">{children}</main>
    </div>
  );
}
