import type { MergeRequest } from '@prisma/client';

const DEFAULT_BODY_TEMPLATE = '{"text":"{{message}}"}';

function buildMessage(mr: MergeRequest): string {
  const labels = mr.labels.length ? mr.labels.map((l) => `\`${l}\``).join(' ') : '_none_';
  const reviewers = mr.reviewerNames.length ? mr.reviewerNames.join(', ') : '_none_';
  const lines: (string | null)[] = [
    `## 🔀 New Merge Request — **${mr.projectName}**`,
    `**[${mr.title}](${mr.mrUrl})**`,
    '',
    '| Field | Value |',
    '|---|---|',
    `| Author | @${mr.authorUsername} (${mr.authorName}) |`,
    `| Branch | \`${mr.sourceBranch}\` → \`${mr.targetBranch}\` |`,
    `| Reviewers | ${reviewers} |`,
    `| Labels | ${labels} |`,
    `| Approvals required | ${mr.approvalsRequired} |`,
    mr.isDraft ? '| Status | 📝 Draft |' : null,
    '',
    mr.description
      ? `> ${mr.description.slice(0, 300)}${mr.description.length > 300 ? '…' : ''}`
      : null,
    '',
    `[Open MR →](${mr.mrUrl})`,
  ];

  return lines.filter((l): l is string => l !== null).join('\n');
}

function buildBody(message: string): string {
  const template = process.env.NOTIFY_BODY_TEMPLATE ?? DEFAULT_BODY_TEMPLATE;
  // escaped message
  const escaped = message
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');

  return template.replace('{{message}}', escaped);
}

function buildHeaders(): Record<string, string> {
  const base: Record<string, string> = { 'Content-Type': 'application/json' };
  const extra = process.env.NOTIFY_HEADERS;
  if (!extra) {
    return base;
  }

  try {
    const parsed = JSON.parse(extra) as Record<string, string>;
    return { ...base, ...parsed };
  } catch {
    console.warn('[NOTIFY] NOTIFY_HEADERS is not valid JSON, ignoring...');
    return base;
  }
}

export async function sendNotification(mr: MergeRequest): Promise<void> {
  const url = process.env.NOTIFY_WEBHOOK_URL;
  if (!url) {
    console.warn('[NOTIFY] NOTIFY_WEBHOOK_URL is missing, skip notification...');
    return;
  }

  const message = buildMessage(mr);
  const body = buildBody(message);
  const headers = buildHeaders();

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body,
  });

  if (!res.ok) {
    const responseText = await res.text();
    throw new Error(`[Notify] POST to ${url} failed ${res.status}: ${responseText}`);
  }
}
