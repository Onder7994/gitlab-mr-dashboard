'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import styles from './Topbar.module.css';

interface Props {
  user: { name?: string | null; email?: string | null };
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}

const navItems = [
  {
    href: '/',
    label: 'Overview',
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    href: '/mrs',
    label: 'Merge Requests',
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="6" cy="6" r="2" />
        <circle cx="6" cy="18" r="2" />
        <circle cx="18" cy="6" r="2" />
        <path d="M6 8v8" />
        <path d="M6 8s6 0 8 4 4 6 4 6V8" />
      </svg>
    ),
  },
];

export function Topbar({ user, isOpen, onOpen, onClose }: Props) {
  const pathname = useRef(usePathname());
  const drawerRef = useRef<HTMLDivElement>(null);

  // Close on route change
  const currentPath = usePathname();
  useEffect(() => {
    if (currentPath !== pathname.current) {
      pathname.current = currentPath;
      onClose();
    }
  }, [currentPath, onClose]);

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Lock body scroll when drawer open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Focus trap
  useEffect(() => {
    if (isOpen) drawerRef.current?.focus();
  }, [isOpen]);

  const initials = (user.name ?? user.email ?? 'U')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      {/* ─── Top bar strip ─── */}
      <header className={styles.topbar} role="banner">
        <button
          className={styles.hamburger}
          onClick={onOpen}
          aria-label="Open navigation"
          aria-expanded={isOpen}
          aria-controls="mobile-drawer"
          type="button"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <Link href="/" className={styles.logo} aria-label="Dashboard home">
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect width="28" height="28" rx="6" fill="currentColor" fillOpacity="0.12" />
            <path d="M14 4L5 11L8.5 22H19.5L23 11L14 4Z" fill="currentColor" />
            <path d="M14 4L11 15H17L14 4Z" fill="currentColor" fillOpacity="0.5" />
          </svg>
          <span className={styles.logoText}>MR Dashboard</span>
        </Link>

        <ThemeToggle />
      </header>

      <div
        className={`${styles.overlay} ${isOpen ? styles.overlayVisible : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <nav
        id="mobile-drawer"
        ref={drawerRef}
        className={`${styles.drawer} ${isOpen ? styles.drawerOpen : ''}`}
        aria-label="Mobile navigation"
        aria-hidden={!isOpen}
        tabIndex={-1}
      >
        <div className={styles.drawerHeader}>
          <div className={styles.drawerLogo}>
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="6" fill="currentColor" fillOpacity="0.12" />
              <path d="M14 4L5 11L8.5 22H19.5L23 11L14 4Z" fill="currentColor" />
              <path d="M14 4L11 15H17L14 4Z" fill="currentColor" fillOpacity="0.5" />
            </svg>
            <span className={styles.logoText}>MR Dashboard</span>
          </div>
          <button
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close navigation"
            type="button"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <ul className={styles.drawerNav} role="list">
          {navItems.map(({ href, label, icon }) => {
            const active = href === '/' ? currentPath === '/' : currentPath.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={`${styles.drawerLink} ${active ? styles.drawerLinkActive : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  {icon}
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className={styles.drawerFooter}>
          <div className={styles.userRow}>
            <div className={styles.avatar}>{initials}</div>
            <div className={styles.userInfo}>
              <div className={styles.userName}>{user.name ?? 'User'}</div>
              <div className={styles.userEmail}>{user.email}</div>
            </div>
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
      </nav>
    </>
  );
}
