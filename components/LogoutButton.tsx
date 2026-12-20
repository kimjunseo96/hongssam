import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default function LogoutButton({ className = "btn ghost small" }: { className?: string }) {
  async function logout() {
    "use server";
    const sb = await createClient();
    await sb.auth.signOut();
    redirect("/login");
  }
  return (
    <form action={logout}>
      <button className={className} type="submit" style={{ background: "transparent", border: "none", cursor: "pointer", padding: 0, font: "inherit" }}>
        로그아웃
      </button>
    </form>
  );
}
