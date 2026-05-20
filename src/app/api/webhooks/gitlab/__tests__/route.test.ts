import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    mergeRequest: {
      deleteMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      upsert: vi.fn(),
    },
  },
}));

vi.mock('@/lib/notifications', () => ({
  sendNotification: vi.fn(),
}));

import { POST } from '../route';
import { prisma } from '@/lib/prisma';
import { sendNotification } from '@/lib/notifications';

const SECRET = 'my-secret';
const mockDeleteMany = vi.mocked(prisma.mergeRequest.deleteMany);
const mockFindUnique = vi.mocked(prisma.mergeRequest.findUnique);
const mockUpdate = vi.mocked(prisma.mergeRequest.update);
const mockUpsert = vi.mocked(prisma.mergeRequest.upsert);
const mockSendNotification = vi.mocked(sendNotification);

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest('http://localhost/api/webhooks/gitlab', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function makeAuthedRequest(body: unknown) {
  return makeRequest(body, { 'x-gitlab-token': SECRET });
}

const basePayload = {
  object_kind: 'merge_request',
  object_attributes: {
    iid: 42,
    title: 'My MR',
    description: 'My MR description',
    state: 'opened',
    action: 'open',
    source_branch: 'feature/x',
    target_branch: 'main',
    url: 'https://gitlab.example.com/mr/42',
    work_in_progress: false,
    draft: false,
    created_at: new Date(),
    updated_at: new Date(),
  },
  project: {
    id: 10,
    name: 'my-project',
    web_url: 'https://gitlab.example.com/my-project',
  },
  user: {
    name: 'Alice',
    username: 'alice',
    avatar_url: 'https://gitlab.example.com/avatar',
  },
  labels: [],
  reviewers: [],
};

beforeEach(() => {
  vi.resetAllMocks();
  process.env.GITLAB_WEBHOOK_SECRET = SECRET;
});

describe('POST /api/webhooks/gitlab - secret validation', () => {
  it('returns 401 when secret is set and header is missing', async () => {
    process.env.GITLAB_WEBHOOK_SECRET = 'my-secret';
    const res = await POST(makeRequest(basePayload));
    expect(res.status).toBe(401);
  });

  it('returns 401 when secret does not match', async () => {
    process.env.GITLAB_WEBHOOK_SECRET = 'my-secret';
    const res = await POST(makeRequest(basePayload, { 'x-gitlab-token': 'wrong' }));
    expect(res.status).toBe(401);
  });

  it('proceeds when correct secret is provided', async () => {
    process.env.GITLAB_WEBHOOK_SECRET = 'my-secret';
    mockUpsert.mockResolvedValue({ id: '1' } as any);
    const res = await POST(makeRequest(basePayload, { 'x-gitlab-token': 'my-secret' }));
    expect(res.status).toBe(200);
  });

  it('returns 401 without secret when env var is not set', async () => {
    mockUpsert.mockResolvedValue({ id: '1' } as any);
    const res = await POST(makeRequest(basePayload));
    expect(res.status).toBe(401);
  });
});

describe('POST /api/webhooks/gitlab - JSON parsing', () => {
  it('returns 400 for invalid JSON', async () => {
    const req = new NextRequest('http://localhost/api/webhooks/gitlab', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-gitlab-token': SECRET },
      body: 'not-json{{',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('Invalid JSON');
  });
});

describe('POST /api/webhooks/gitlab - event filtering', () => {
  it('ignores non merge requests events', async () => {
    const payload = { ...basePayload, object_kind: 'push' };
    const res = await POST(makeAuthedRequest(payload));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.message).toBe('Ignored');
    expect(mockUpsert).not.toHaveBeenCalled();
  });
});

describe('POST /api/webhooks/gitlab - delete on merge/close', () => {
  it('deletes MR from DB when state is merged', async () => {
    mockDeleteMany.mockResolvedValue({ count: 1 });
    const payload = {
      ...basePayload,
      object_attributes: { ...basePayload.object_attributes, state: 'merged' },
    };
    const res = await POST(makeAuthedRequest(payload));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.action).toBe('deleted');
    expect(body.reason).toBe('merged');
    expect(mockDeleteMany).toHaveBeenCalledWith({
      where: { mrIid: 42, projectId: 10 },
    });
  });

  it('deletes MR from DB when state is closed', async () => {
    mockDeleteMany.mockResolvedValue({ count: 1 });
    const payload = {
      ...basePayload,
      object_attributes: { ...basePayload.object_attributes, state: 'closed' },
    };
    const res = await POST(makeAuthedRequest(payload));
    const body = await res.json();
    expect(body.reason).toBe('closed');
    expect(mockDeleteMany).toHaveBeenCalled();
  });
});

describe('POST /api/webhooks/gitlab - approvals', () => {
  const approvalPayload = (action: string) => ({
    ...basePayload,
    object_attributes: { ...basePayload.object_attributes, action },
  });

  it('increments approvalsCount on approved', async () => {
    const existing = { id: 'mr1', approvalsCount: 1, approvalsRequired: 2 };
    mockFindUnique.mockResolvedValue(existing as any);
    mockUpdate.mockResolvedValue({
      id: 'mr1',
      approvalsCount: 2,
      canMerge: true,
    } as any);

    const res = await POST(makeAuthedRequest(approvalPayload('approved')));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.approvalsCount).toBe(2);
    expect(body.canMerge).toBe(true);

    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: 'mr1' },
      data: { approvalsCount: 2, canMerge: true, gitlabUpdatedAt: expect.any(Date) },
    });
  });

  it('decrements approvalsCount on unapproved, floor is 0', async () => {
    const existing = { id: 'mr1', approvalsCount: 0, approvalsRequired: 1 };
    mockFindUnique.mockResolvedValue(existing as any);
    mockUpdate.mockResolvedValue({ id: 'mr1', approvalsCount: 0, canMerge: false } as any);

    const res = await POST(makeAuthedRequest(approvalPayload('unapproved')));
    const body = await res.json();
    expect(body.approvalsCount).toBe(0);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ approvalsCount: 0 }) })
    );
  });

  it('returns skipped when MR not found in DB', async () => {
    mockFindUnique.mockResolvedValue(null);
    const res = await POST(makeAuthedRequest(approvalPayload('approved')));
    const body = await res.json();
    expect(body.action).toBe('skipped');
    expect(body.reason).toBe('MR not found');
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

describe('POST /api/webhooks/gitlab — upsert MR', () => {
  it('upserts MR data on open action', async () => {
    mockUpsert.mockResolvedValue({ id: 'mr42' } as any);

    const res = await POST(makeAuthedRequest(basePayload));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.mrId).toBe('mr42');
    expect(body.action).toBe('open');

    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { mrIid_projectId: { mrIid: 42, projectId: 10 } },
        create: expect.objectContaining({
          mrIid: 42,
          projectId: 10,
          title: 'My MR',
          authorUsername: 'alice',
          approvalsCount: 0,
          canMerge: false,
        }),
      })
    );
  });

  it('sends notification on open action', async () => {
    const created = { id: 'mr42', title: 'My MR' };
    mockUpsert.mockResolvedValue(created as any);
    mockSendNotification.mockResolvedValue(undefined);

    await POST(makeAuthedRequest(basePayload));

    expect(mockSendNotification).toHaveBeenCalledWith(created);
  });

  it('does NOT send notification for non-open actions', async () => {
    const payload = {
      ...basePayload,
      object_attributes: { ...basePayload.object_attributes, action: 'update' },
    };
    mockUpsert.mockResolvedValue({ id: 'mr42' } as any);

    await POST(makeAuthedRequest(payload));

    expect(mockSendNotification).not.toHaveBeenCalled();
  });

  it('handles notification error gracefully without failing the response', async () => {
    mockUpsert.mockResolvedValue({ id: 'mr42' } as any);
    mockSendNotification.mockRejectedValue(new Error('Webhook down'));
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await POST(makeAuthedRequest(basePayload));
    expect(res.status).toBe(200);

    consoleSpy.mockRestore();
  });

  it('maps state: opened → OPENED', async () => {
    mockUpsert.mockResolvedValue({ id: 'x' } as any);
    await POST(makeAuthedRequest(basePayload));
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ state: 'OPENED' }),
      })
    );
  });

  it('sets isDraft from draft field', async () => {
    const payload = {
      ...basePayload,
      object_attributes: { ...basePayload.object_attributes, draft: true, action: 'update' },
    };
    mockUpsert.mockResolvedValue({ id: 'x' } as any);
    await POST(makeAuthedRequest(payload));

    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ isDraft: true }),
      })
    );
  });

  it('maps labels and reviewers correctly', async () => {
    const payload = {
      ...basePayload,
      labels: [{ title: 'bug' }, { title: 'urgent' }],
      reviewers: [{ name: 'Bob' }, { name: 'Carol' }],
      object_attributes: { ...basePayload.object_attributes, action: 'update' },
    };
    mockUpsert.mockResolvedValue({ id: 'x' } as any);
    await POST(makeAuthedRequest(payload));

    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          labels: ['bug', 'urgent'],
          reviewerNames: ['Bob', 'Carol'],
        }),
      })
    );
  });

  it('defaults approvalsRequired to 1 when not provided', async () => {
    mockUpsert.mockResolvedValue({ id: 'x' } as any);
    await POST(makeAuthedRequest(basePayload));
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ approvalsRequired: 1 }),
      })
    );
  });
});
