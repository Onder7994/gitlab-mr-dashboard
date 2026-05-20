import { LoginForm } from '@/components/auth/LoginForm';
import styles from './page.module.css';
import { Suspense } from 'react';

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>
          {/* Inline SVG logo */}
          <svg className={styles.logoIcon} viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <rect width="36" height="36" rx="8" fill="currentColor" fillOpacity="0.12" />
            <path d="M18 6L7 14.5L11 27.5H25L29 14.5L18 6Z" fill="currentColor" />
            <path d="M18 6L14 19H22L18 6Z" fill="currentColor" fillOpacity="0.5" />
          </svg>
          <span className={styles.logoText}>GitLab MR Dashboard</span>
        </div>
        <h1 className={styles.title}>Welcome back</h1>
        <p className={styles.subtitle}>Sign in to continue</p>
        <Suspense fallback={<div className={styles.formSkeleton} />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
