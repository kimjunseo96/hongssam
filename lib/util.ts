/** 한국 시간 기준 오늘 날짜 (YYYY-MM-DD) */
export function todayKST() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}
/** 'YYYY-MM' → 그 달 1일과 다음 달 1일 */
export function monthRange(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const start = `${y}-${String(m).padStart(2, "0")}-01`;
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return { start, end: `${ny}-${String(nm).padStart(2, "0")}-01` };
}
export function thisMonthKST() {
  return todayKST().slice(0, 7);
}
export function prevMonthKST() {
  const [y, m] = thisMonthKST().split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}
export function monthLabel(dateOrYm: string) {
  const [y, m] = dateOrYm.split("-");
  return `${y}년 ${Number(m)}월`;
}
export function shortDate(d: string) {
  const [, m, day] = d.slice(0, 10).split("-");
  return `${Number(m)}/${Number(day)}`;
}
export const LEVEL: Record<string, string> = { elementary: "초등부", middle: "중등부", high: "고등부" };
export const ATT: Record<string, string> = { present: "출석", late: "지각", absent: "결석", makeup: "보강" };
export const HW: Record<string, string> = { done: "완료", partial: "일부", missing: "미제출", none: "없음" };
export const ATTITUDE: Record<number, string> = { 1: "아쉬움", 2: "보통", 3: "좋음" };
export const KIND: Record<string, string> = { diagnostic: "진단평가", unit: "단원평가", academy: "자체평가", school_exam: "학교 시험", mock_exam: "모의고사" };
export const STATUS: Record<string, string> = { active: "재원", paused: "휴원", left: "퇴원" };
export const ERROR_TAGS = ["개념 부족", "계산 실수", "문제 해석", "시간 부족", "유형 미숙"];
