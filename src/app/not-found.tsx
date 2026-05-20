import Link from 'next/link';
import styles from './not-found.module.css';

export default function NotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.code}>404</div>
        <svg className={styles.icon} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <path
            d="M24 4L4 38h40L24 4z"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M24 20v10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="34" r="1.5" fill="currentColor" />
        </svg>
        <h1 className={styles.title}>Page not found</h1>
        <p className={styles.text}>The page you're looking for doesn't exist or has been moved.</p>
        <Link href="/" className={styles.btn}>
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
