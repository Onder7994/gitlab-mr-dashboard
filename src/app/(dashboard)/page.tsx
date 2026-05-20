import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { MRCard } from '@/components/mr/MRCard';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect('/login');

  const [opened, canMerge, recent] = await Promise.all([
    prisma.mergeRequest.count({ where: { state: 'OPENED' } }),
    prisma.mergeRequest.count({ where: { state: 'OPENED', canMerge: true } }),
    prisma.mergeRequest.findMany({
      where: { state: 'OPENED' },
      orderBy: { gitlabUpdatedAt: 'desc' },
      take: 6,
    }),
  ]);

  const stats = [
    {
      label: 'Open MRs',
      value: opened,
      color: 'var(--color-primary)',
      bg: 'var(--color-primary-subtle)',
    },
    {
      label: 'Ready to Merge',
      value: canMerge,
      color: 'var(--color-success)',
      bg: 'var(--color-success-highlight)',
    },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.statsGrid}>
        {stats.map(({ label, value, color, bg }) => (
          <div key={label} className={styles.statCard}>
            <div className={styles.statLabel}>{label}</div>
            <div className={styles.statValue} style={{ color }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      {recent.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Recently updated</h2>
            <Link href="/mrs" className={styles.viewAll}>
              View all →
            </Link>
          </div>
          <div className={styles.mrGrid}>
            {recent.map((mr) => (
              <MRCard key={mr.id} mr={mr} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
