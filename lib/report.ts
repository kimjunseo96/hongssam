import type { SupabaseClient } from "@supabase/supabase-js";
import { monthRange } from "./util";

export type Summary = {
  lessons: number;
  attendance: Record<string, number>;
  homework: Record<string, number>;
  units: string[];
  notes: { date: string; note: string }[];
  scores: { title: string; date: string; score: number | null; max: number; avg: number | null; cause: string | null }[];
  prevScore: { title: string; score: number | null } | null;
  errorTags: Record<string, number>;
};

/** 한 달 동안 쌓인 기록을 모아 보고서 1~3번 칸(자동 칸)을 만든다. 기록이 없으면 빈 값 그대로 둔다. */
export async function buildSummary(sb: SupabaseClient, studentId: string, ym: string): Promise<Summary> {
  const { start, end } = monthRange(ym);
  const [{ data: recs }, { data: sc }, { data: prev }, { data: tags }] = await Promise.all([
    sb.from("lesson_records").select("attendance, homework_status, public_note, units(title, sort_order), lessons!inner(lesson_date)")
      .eq("student_id", studentId).gte("lessons.lesson_date", start).lt("lessons.lesson_date", end),
    sb.from("scores").select("score, cause_note, assessments!inner(id, title, taken_on, max_score)")
      .eq("student_id", studentId).gte("assessments.taken_on", start).lt("assessments.taken_on", end),
    sb.from("scores").select("score, assessments!inner(title, taken_on)")
      .eq("student_id", studentId).lt("assessments.taken_on", start),
    sb.from("error_tags").select("tag").eq("student_id", studentId).gte("created_at", start).lt("created_at", end),
  ]);
  const r = (recs ?? []).sort((a: any, b: any) => a.lessons.lesson_date.localeCompare(b.lessons.lesson_date));
  const attendance: Record<string, number> = {}, homework: Record<string, number> = {}, errorTags: Record<string, number> = {};
  const units: string[] = [];
  r.forEach((x: any) => {
    if (x.attendance) attendance[x.attendance] = (attendance[x.attendance] ?? 0) + 1;
    if (x.homework_status && x.homework_status !== "none") homework[x.homework_status] = (homework[x.homework_status] ?? 0) + 1;
    if (x.units?.title && !units.includes(x.units.title)) units.push(x.units.title);
  });
  (tags ?? []).forEach((t: any) => (errorTags[t.tag] = (errorTags[t.tag] ?? 0) + 1));
  const scores = await Promise.all((sc ?? []).sort((a: any, b: any) => a.assessments.taken_on.localeCompare(b.assessments.taken_on)).map(async (s: any) => {
    const { data: avg } = await sb.rpc("class_average", { aid: s.assessments.id });
    return { title: s.assessments.title, date: s.assessments.taken_on, score: s.score, max: Number(s.assessments.max_score), avg: (avg as number | null) ?? null, cause: s.cause_note };
  }));
  const p = (prev ?? []).sort((a: any, b: any) => b.assessments.taken_on.localeCompare(a.assessments.taken_on))[0] as any;
  return {
    lessons: r.length, attendance, homework, units,
    notes: r.filter((x: any) => x.public_note).slice(-4).map((x: any) => ({ date: x.lessons.lesson_date, note: x.public_note })),
    scores, prevScore: p ? { title: p.assessments.title, score: p.score } : null, errorTags,
  };
}
