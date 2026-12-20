import { redirect } from "next/navigation";
import { createClient, supabaseConfigured } from "./supabase/server";

export type Role = "director" | "teacher" | "student" | "guardian";
export type Profile = { id: string; role: Role; display_name: string; is_active: boolean };

export function homeFor(role: Role) {
  if (role === "director" || role === "teacher") return "/admin";
  if (role === "guardian") return "/parent";
  return "/student";
}

export async function getSession() {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { sb, user: null, profile: null as Profile | null };
  const { data } = await sb
    .from("profiles")
    .select("id, role, display_name, is_active")
    .eq("id", user.id)
    .maybeSingle();
  return { sb, user, profile: (data as Profile | null) ?? null };
}

/** 이 화면을 볼 수 있는 역할인지 확인하고, 아니면 로그인 화면으로 보낸다 */
export async function requireRole(roles: Role[]) {
  if (!supabaseConfigured) redirect("/login");
  const s = await getSession();
  if (!s.user) redirect("/login");
  if (!s.profile || !s.profile.is_active) redirect("/login?error=noprofile");
  if (!roles.includes(s.profile.role)) redirect(homeFor(s.profile.role));
  return { sb: s.sb, user: s.user, profile: s.profile };
}
