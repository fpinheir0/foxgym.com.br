import type { ReactNode } from 'react'
import { SQLiteProvider } from 'expo-sqlite'
export { useSQLiteContext } from 'expo-sqlite'
export * as Secure from 'expo-secure-store'
export function Database({ children }: { children: ReactNode }) {
  return (
    <SQLiteProvider
      databaseName="foxgym.db"
      onInit={async (db) => {
        await db.execAsync(
          'PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS local_state (owner INTEGER PRIMARY KEY, value TEXT NOT NULL)',
        )
      }}
    >
      {children}
    </SQLiteProvider>
  )
}
