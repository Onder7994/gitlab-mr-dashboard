'use client';

import type { MergeRequest } from '@prisma/client';
import styles from './MRCard.module.css';

function formatRelative(date: Date | string): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;

  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function ApprovalPips({ count, required }: { count: number; required: number }) {
  const total = Math.min(Math.max(required, count), 8);

  return (
    <div className={styles.approvalPips} aria-label={`${count} of ${required} approvals`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={`${styles.pip} ${i < count ? styles.pipFilled : styles.pipEmpty}`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function MRCard({ mr }: { mr: MergeRequest }) {
  const initials = mr.authorName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const approvalsFull = mr.approvalsCount >= mr.approvalsRequired;

  return (
    <article
      className={[
        styles.card,
        mr.isDraft ? styles.draft : '',
        mr.canMerge ? styles.canMerge : '',
        mr.hasConflicts ? styles.conflicts : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles.header}>
        <div className={styles.avatar} aria-hidden="true">
          {mr.authorAvatar ? (
            <img src={mr.authorAvatar} alt="" width={36} height={36} loading="lazy" />
          ) : (
            initials
          )}
        </div>

        <div className={styles.headerMeta}>
          <div className={styles.projectLine}>
            <span className={styles.projectName}>{mr.projectName}</span>
            <span className={styles.mrIid}>!{mr.mrIid}</span>
          </div>

          <h3 className={styles.title}>
            <a
              href={mr.mrUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.titleLink}
            >
              {mr.title}
            </a>
          </h3>

          <div className={styles.badges}>
            {mr.isDraft && <span className={`${styles.badge} ${styles.badgeDraft}`}>Draft</span>}
            {mr.hasConflicts && (
              <span className={`${styles.badge} ${styles.badgeConflict}`}>Conflicts</span>
            )}
            {mr.canMerge && (
              <span className={`${styles.badge} ${styles.badgeReady}`}>Ready to merge</span>
            )}
            {mr.labels.slice(0, 3).map((l) => (
              <span key={l} className={`${styles.badge} ${styles.badgeLabel}`}>
                {l}
              </span>
            ))}
            {mr.labels.length > 3 && (
              <span className={`${styles.badge} ${styles.badgeLabel}`}>
                +{mr.labels.length - 3}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className={styles.branches}>
        <code className={styles.branch}>{mr.sourceBranch}</code>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={styles.branchArrow}
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
        <code className={styles.branch}>{mr.targetBranch}</code>
      </div>

      {mr.reviewerNames.length > 0 && (
        <div className={styles.reviewers}>
          <span className={styles.reviewersLabel}>
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            Awaiting review
          </span>
          <div className={styles.reviewerList}>
            {mr.reviewerNames.map((name) => {
              const ini = name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
              return (
                <span key={name} className={styles.reviewerChip} title={name}>
                  {ini}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className={styles.footer}>
        <div className={styles.authorBlock}>
          <span className={styles.authorName}>{mr.authorName}</span>
          <span className={styles.time}>{formatRelative(mr.gitlabUpdatedAt)}</span>
        </div>

        <div className={styles.approvalsBlock}>
          <ApprovalPips count={mr.approvalsCount} required={mr.approvalsRequired} />
          <span
            className={[
              styles.approvalCount,
              approvalsFull ? styles.approvalCountFull : styles.approvalCountPartial,
            ].join(' ')}
            style={{ fontVariantNumeric: 'tabular-nums' }}
            aria-label={`${mr.approvalsCount} of ${mr.approvalsRequired} approvals`}
          >
            {mr.approvalsCount}/{mr.approvalsRequired}
          </span>
        </div>
      </div>
    </article>
  );
}
