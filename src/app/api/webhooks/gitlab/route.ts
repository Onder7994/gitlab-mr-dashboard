import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendNotification } from '@/lib/notifications';
import { MRState } from '@prisma/client';

interface GitlabMrPayload {
  object_kind: string;
  object_attributes: {
    iid: number;
    title: string;
    description: string;
    state: string;
    action?: string;
    source_branch: string;
    target_branch: string;
    url: string;
    work_in_progress: boolean;
    draft: boolean;
    created_at: string;
    updated_at: string;
    closed_at?: string;
    merged_at?: string;
    approvals_before_merge?: number;
  };
  project: { id: number; name: string; web_url: string };
  user: { name: string; username: string; avatar_url?: string };
  labels?: Array<{ title: string }>;
  reviewers?: Array<{ name: string; state?: string; re_requested?: boolean }>;
  changes?: { state?: { current: string } };
}

function mapState(s: string): MRState {
  if (s === 'merged') return 'MERGED';
  if (s === 'closed') return 'CLOSED';
  return 'OPENED';
}

export async function POST(req: NextRequest) {
  const secret = process.env.GITLAB_WEBHOOK_SECRET;
  if (!secret || req.headers.get('x-gitlab-token') !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: GitlabMrPayload;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (body.object_kind !== 'merge_request') {
    return NextResponse.json({ message: 'Ignored' });
  }

  const { object_attributes: oa, project, user, labels, reviewers } = body;
  const action = oa.action;

  // Delete from database if merge or close
  if (oa.state == 'merged' || oa.state == 'closed') {
    await prisma.mergeRequest.deleteMany({
      where: { mrIid: oa.iid, projectId: project.id },
    });
    return NextResponse.json({ ok: true, action: 'deleted', reason: oa.state });
  }

  // Approve or revoke approve - descrease count in database
  if (action === 'approved' || action === 'unapproved') {
    const existing = await prisma.mergeRequest.findUnique({
      where: { mrIid_projectId: { mrIid: oa.iid, projectId: project.id } },
    });

    if (existing) {
      const delta = action === 'approved' ? 1 : -1;
      const approvalsCount = Math.max(0, existing.approvalsCount + delta);
      const canMerge = approvalsCount >= existing.approvalsRequired;

      const updated = await prisma.mergeRequest.update({
        where: { id: existing.id },
        data: { approvalsCount, canMerge, gitlabUpdatedAt: new Date(oa.updated_at) },
      });

      return NextResponse.json({
        ok: true,
        mrId: updated.id,
        action,
        approvalsCount: updated.approvalsCount,
        canMerge: updated.canMerge,
      });
    }

    return NextResponse.json({ ok: true, action: 'skipped', reason: 'MR not found' });
  }

  const approvalsRequired = oa.approvals_before_merge ?? 1;
  const reviewerNames = (reviewers ?? []).map((r) => r.name);

  const data = {
    mrIid: oa.iid,
    projectId: project.id,
    projectName: project.name,
    projectUrl: project.web_url,
    title: oa.title,
    description: oa.description ?? null,
    state: mapState(oa.state),
    authorName: user.name,
    authorUsername: user.username,
    authorAvatar: user.avatar_url ?? null,
    sourceBranch: oa.source_branch,
    targetBranch: oa.target_branch,
    mrUrl: oa.url,
    isDraft: oa.draft ?? oa.work_in_progress ?? false,
    labels: (labels ?? []).map((l) => l.title),
    reviewerNames,
    approvalsRequired,
    closedAt: oa.closed_at ? new Date(oa.closed_at) : null,
    mergedAt: oa.merged_at ? new Date(oa.merged_at) : null,
    gitlabCreatedAt: new Date(oa.created_at),
    gitlabUpdatedAt: new Date(oa.updated_at),
  };

  const mr = await prisma.mergeRequest.upsert({
    where: { mrIid_projectId: { mrIid: data.mrIid, projectId: data.projectId } },
    create: { ...data, approvalsCount: 0, canMerge: false },
    update: data,
  });

  if (action === 'open') {
    try {
      await sendNotification(mr);
    } catch (error) {
      console.error('[webhook] Notification error: ', error);
    }
  }

  return NextResponse.json({ ok: true, mrId: mr.id, action });
}
