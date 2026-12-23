export type Entry = { uuid: string; attempt?: number; retryAt?: number; conflict?: boolean }
export function remaining(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}
export function ready(entry: Entry | undefined, now: number) {
  return !!entry && !entry.conflict && (entry.retryAt ?? 0) <= now
}
export async function deliver<T extends Entry>(
  queue: T[],
  send: (item: T) => Promise<unknown>,
  now: () => number,
) {
  const first = queue[0]
  if (!first) return { queue }
  try {
    await send(first)
    return { queue: queue.slice(1) }
  } catch (error) {
    const status = Number((error as { status?: number })?.status)
    const conflict = status >= 400 && status < 500 && status !== 408 && status !== 429
    const attempt = (first.attempt ?? 0) + 1
    const retryAt = now() + Math.min(300000, 5000 * 2 ** Math.min(attempt - 1, 6))
    return { queue: [{ ...first, attempt, retryAt, conflict }, ...queue.slice(1)], error }
  }
}
