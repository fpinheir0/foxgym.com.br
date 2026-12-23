export type Target = { sets: number; reps: number }
export type DayGoal = { weekday: number; targets: Target[] }
export const weekdays = ['Livre', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
export const fallback = { sets: 1, reps: 10 }
export function nextPending(ids: number[], done: number[], current: number) {
  for (let offset = 1; offset <= ids.length; offset++) {
    const next = (current + offset) % ids.length
    if (!done.includes(ids[next])) return next
  }
  return -1
}
