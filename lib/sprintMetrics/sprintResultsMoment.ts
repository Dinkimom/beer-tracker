/** Итог спринта словом — по числу кружек (окно «Итоги спринта»). */
export function sprintResultsVerdict(glasses: number): 'fair' | 'good' | 'great' | 'weak' {
  if (glasses >= 4.5) return 'great';
  if (glasses >= 3.5) return 'good';
  if (glasses >= 2.5) return 'fair';
  return 'weak';
}
