'use client';

import { useState, useEffect, useCallback } from 'react';
import type { MergeRequest } from '@prisma/client';
import { MRCard } from '@/components/mr/MRCard';
import styles from './MRList.module.css';

const POLL_INTERVAL = process.env.GITLAB_POLL_INTERVAL ?? 15_000;

type FilterType = 'all' | 'ready' | 'draft' | 'conflicts';

export function MRList({
  initialMrs,
  state,
}: {
  initialMrs: MergeRequest[];
  state: 'OPENED' | 'MERGED' | 'CLOSED';
}) {
  const [mrs, setMrs] = useState(initialMrs);
  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');

  const fetchMrs = useCallback(async () => {
    const res = await fetch(`/api/mr?state=${state}`);
    if (res.ok) setMrs(await res.json());
  }, [state]);

  // Live polling
  useEffect(() => {
    const id = setInterval(fetchMrs, POLL_INTERVAL as number);
    return () => clearInterval(id);
  }, [fetchMrs]);

  const filtered = mrs.filter((mr) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      mr.title.toLowerCase().includes(q) ||
      mr.authorName.toLowerCase().includes(q) ||
      mr.projectName.toLowerCase().includes(q);
    const matchFilter =
      filter === 'all'
        ? true
        : filter === 'ready'
          ? mr.canMerge
          : filter === 'draft'
            ? mr.isDraft
            : filter === 'conflicts'
              ? mr.hasConflicts
              : true;

    return matchSearch && matchFilter;
  });

  const counts = {
    all: mrs.length,
    ready: mrs.filter((m) => m.canMerge).length,
    draft: mrs.filter((m) => m.isDraft).length,
    conflicts: mrs.filter((m) => m.hasConflicts).length,
  };

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="Filter merge requests">
          {(Object.entries(counts) as [FilterType, number][]).map(([key, count]) => (
            <button
              key={key}
              type="button"
              className={`${styles.filterBtn} ${filter === key ? styles.active : ''}`}
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
            >
              {key.charAt(0).toUpperCase() + key.slice(1)}
              {count > 0 && (
                <span
                  className={styles.filterCount}
                  style={{
                    background:
                      filter === key ? 'var(--color-primary)' : 'var(--color-surface-offset)',
                    color: filter === key ? 'white' : 'var(--color-text-muted)',
                    borderRadius: 'var(--radius-full)',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 600,
                    padding: '1px 6px',
                    minWidth: 18,
                    textAlign: 'center',
                  }}
                >
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className={styles.searchWrap}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={styles.searchIcon}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, author, reviewer…"
            className={styles.searchInput}
            aria-label="Search merge requests"
          />
        </div>
      </div>

      <div className={styles.meta}>
        <span className={styles.count}>
          {filtered.length !== mrs.length
            ? `${filtered.length} of ${mrs.length}`
            : String(mrs.length)}{' '}
          MR{mrs.length !== 1 ? 's' : ''}
        </span>
        <div className={styles.liveIndicator} title="Auto-refreshes every 10 seconds">
          <span className={styles.liveDot} aria-hidden="true" />
          Live
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.emptyState} role="status">
          <svg
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            style={{ color: 'var(--color-text-faint)' }}
            aria-hidden="true"
          >
            <circle cx="6" cy="6" r="2" />
            <path cx="6" cy="18" r="2" />
            <circle cx="18" cy="6" r="2" />
            <path d="M6 8v8" />
            <path d="M6 8s6 0 8 4 4 6 4 6V8" />
          </svg>
          <h3 className={styles.emptyTitle}>No merge requests</h3>
          <p className={styles.emptyText}>
            {search
              ? 'No results for that search. Try a different term.'
              : 'MRs will appear here when GitLab sends a webhook event.'}
          </p>
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map((mr) => (
            <MRCard key={mr.id} mr={mr} />
          ))}
        </div>
      )}
    </div>
  );
}
