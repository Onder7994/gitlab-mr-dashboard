import styles from './loading.module.css';

function SkeletonCard() {
  return (
    <div className={styles.skeletonCard}>
      <div className={styles.skeletonRow}>
        <div className={`${styles.skeleton} ${styles.skeletonAvatar}`} />
        <div className={styles.skeletonLines}>
          <div className={`${styles.skeleton} ${styles.skeletonLine}`} style={{ width: '45%' }} />
          <div className={`${styles.skeleton} ${styles.skeletonLine}`} style={{ width: '85%' }} />
          <div className={`${styles.skeleton} ${styles.skeletonLine}`} style={{ width: '60%' }} />
        </div>
      </div>
      <div className={`${styles.skeleton} ${styles.skeletonBranch}`} />
      <div className={styles.skeletonFooter}>
        <div
          className={`${styles.skeleton} ${styles.skeletonFooterItem}`}
          style={{ width: '30%' }}
        />
        <div
          className={`${styles.skeleton} ${styles.skeletonFooterItem}`}
          style={{ width: '20%' }}
        />
      </div>
    </div>
  );
}

export default function Loading() {
  return (
    <div className={styles.page}>
      <div className={styles.statsGrid}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={styles.statCard}>
            <div className={`${styles.skeleton} ${styles.statLabel}`} />
            <div className={`${styles.skeleton} ${styles.statValue}`} />
          </div>
        ))}
      </div>

      <div className={styles.sectionHeader}>
        <div className={`${styles.skeleton} ${styles.sectionTitle}`} />
      </div>

      <div className={styles.grid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}
