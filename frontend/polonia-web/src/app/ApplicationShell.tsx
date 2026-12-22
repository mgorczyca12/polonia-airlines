import type { ReactNode } from 'react'
import { AppFooter } from './AppFooter'
import { AppHeader } from './AppHeader'
import styles from './ApplicationShell.module.scss'

interface ApplicationShellProps {
  children: ReactNode
}

export function ApplicationShell({ children }: ApplicationShellProps) {
  return (
    <div className={styles.shell}>
      <AppHeader />
      {import.meta.env.MODE === 'development' &&
        import.meta.env.VITE_POLONIA_WEB_API_MODE === 'mock' && (
          <aside className={styles.demoNotice} role="status">
            Demo mode: all flights, fares, and reservations are synthetic. No
            real booking is made.
          </aside>
        )}
      <main className={styles.main}>{children}</main>
      <AppFooter />
    </div>
  )
}
