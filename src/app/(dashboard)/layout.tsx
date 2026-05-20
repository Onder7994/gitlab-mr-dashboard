import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileNav } from '@/components/layout/MobileNav';
import styles from './layout.module.css';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect('/login');

  return (
    <div className={styles.shell}>
      <Sidebar user={session.user} />

      <div className={styles.main}>
        <MobileNav user={session.user} />
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
