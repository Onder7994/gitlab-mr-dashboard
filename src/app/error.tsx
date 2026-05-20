'use client';

import { useEffect } from 'react';
import styles from './error.module.css';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[App Error]', error);
  }, [error]);

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.code}>500</div>
        <svg className={styles.icon} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="2.5" />
          <path d="M24 14v12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="32" r="1.5" fill="currentColor" />
        </svg>
        <h1 className={styles.title}>Something went wrong</h1>
        <p className={styles.text}>
          An unexpected error occurred. You can try again or return to the dashboard.
        </p>
        {error.digest && <code className={styles.digest}>Error ID: {error.digest}</code>}
        <div className={styles.actions}>
          <button className={styles.btnPrimary} onClick={reset} type="button">
            Try again
          </button>
          <a href="/" className={styles.btnGhost}>
            Back to dashboard
          </a>
        </div>
      </div>
    </main>
  );
}
