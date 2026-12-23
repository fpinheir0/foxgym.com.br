// Browser parity preview only. No sensitive credentials in browser storage.
import type { ReactNode } from 'react'
const sessions = new Map<string, string>()
const state = new Map<number, string>()
export const Secure = {
  async getItemAsync(key: string) {
    return sessions.get(key) ?? null
  },
  async setItemAsync(key: string, v: string) {
    sessions.set(key, v)
  },
  async deleteItemAsync(key: string) {
    sessions.delete(key)
  },
}
export function Database({ children }: { children: ReactNode }) {
  return <>{children}</>
}
export function useSQLiteContext() {
  return {
    async getFirstAsync(_sql: string, id: number) {
      return state.has(id) ? { value: state.get(id) } : null
    },
    async runAsync(_sql: string, id: number, value?: string) {
      if (value) state.set(id, value)
      else state.delete(id)
    },
  }
}
