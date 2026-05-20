import type { MergeRequest } from '@prisma/client';

export async function sendMattermostNotification(mr: MergeRequest) {
  const url = process.env.MATTERMOST_WEBHOOK_URL;
  if (!url) {
    console.warn('[Mattermost] MATTERMOST_WEBHOOK_URL is missing');
    return;
  }

  const labels = mr.labels.length ? mr.labels.map((l) => `\`${l}\``).join(' ') : '_none_';

  const text = [
    `## 🔀 New Merge Request — **${mr.projectName}**`,
    `**[${mr.title}](${mr.mrUrl})**`,
    ``,
    `| Field | Value |`,
    `|---|---|`,
    `| Author | @${mr.authorUsername} (${mr.authorName}) |`,
    `| Branch | \`${mr.sourceBranch}\` → \`${mr.targetBranch}\` |`,
    `| Labels | ${labels} |`,
    `| Approvals required | ${mr.approvalsRequired} |`,
    mr.isDraft ? `| Status | 📝 Draft |` : '',
    ``,
    mr.description
      ? `> ${mr.description.slice(0, 300)}${mr.description.length > 300 ? '…' : ''}`
      : '',
    ``,
    `[Open MR →](${mr.mrUrl})`,
  ]
    .filter((l) => l !== undefined)
    .join('\n');

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, username: 'GitLab MR Bot', icon_emoji: ':gitlab:' }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Mattermost webhook failed ${res.status}: ${body}`);
  }
}
