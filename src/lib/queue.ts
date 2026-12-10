/**
 * Runs `fn` over items with at most `limit` in flight. Stops starting new work once
 * `shouldStop()` returns true (used for cancellation and for superseded settings).
 */
export async function mapLimit<T>(items: T[], limit: number, fn: (item: T, index: number) => Promise<void>, shouldStop: () => boolean = () => false): Promise<void> {
  let next = 0
  async function worker() {
    while (next < items.length && !shouldStop()) {
      const i = next++
      await fn(items[i]!, i)
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker))
}
