'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import styles from '@/app/(dashboard)/layout.module.css';

interface Props {
  user: { name?: string | null; email?: string | null };
}

const navItems = [
  { href: '/', label: 'Overview', iconPath: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' },
  {
    href: '/mrs',
    label: 'Merge Requests',
    iconPath:
      'M6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 8v8M6 8s6 0 8 4 4 6 4 6V8',
  },
];

export function Sidebar({ user }: Props) {
  const pathname = usePathname();
  const initials = (user.name ?? user.email ?? 'U')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarHeader}>
        <svg className={styles.logoIcon} viewBox="0 0 28 28" fill="none" aria-label="Logo">
          <rect width="28" height="28" rx="6" fill="currentColor" fillOpacity="0.12" />
          <path d="M14 4L5 11L8.5 22H19.5L23 11L14 4Z" fill="currentColor" />
          <path d="M14 4L11 15H17L14 4Z" fill="currentColor" fillOpacity="0.5" />
        </svg>
        <span className={styles.logoText}>GitLab MR Dashboard</span>
      </div>

      <nav className={styles.nav} aria-label="Main navigation">
        {navItems.map(({ href, label, iconPath }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`${styles.navLink} ${active ? styles.active : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <svg
                className={styles.navIcon}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d={iconPath} />
              </svg>
              {label}
            </Link>
          );
        })}
      </nav>

      <div className={styles.sidebarFooter}>
        <div className={styles.userInfo}>
          <div className={styles.userAvatar}>{initials}</div>
          <div className={styles.userName}>
            <div className={styles.userNameText}>{user.name ?? 'User'}</div>
            <div className={styles.userEmail}>{user.email}</div>
          </div>
          <ThemeToggle />
        </div>
        <button
          className={styles.signOutBtn}
          type="button"
          onClick={() => signOut({ callbackUrl: '/login' })}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Sign out
        </button>
      </div>
    </aside>
  );
}
