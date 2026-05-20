import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/auth', () => ({
  auth: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    mergeRequest: {
      count: vi.fn(),
    },
  },
}));

import { GET } from '../route';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const mockAuth = vi.mocked(auth);
const mockCount = vi.mocked(prisma.mergeRequest.count);

beforeEach(() => {
  vi.resetAllMocks();
});

describe('GET /api/stats', () => {
  it('returns 401 when not authorized', async () => {
    mockAuth.mockResolvedValue(null as any);
    const res = await GET();
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe('Unauthorized');
  });

  it('returns all stat counts', async () => {
    mockAuth.mockResolvedValue({ user: { id: '1' } } as any);
    mockCount
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1);

    const res = await GET();
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body).toEqual({ opened: 10, merged: 5, closed: 3, canMerge: 2, drafts: 1 });
  });

  it('queries each state with correct where clause', async () => {
    mockAuth.mockResolvedValue({ user: { id: '1' } } as any);
    mockCount.mockResolvedValue(0);

    await GET();

    expect(mockCount).toHaveBeenCalledWith({ where: { state: 'OPENED' } });
    expect(mockCount).toHaveBeenCalledWith({ where: { state: 'MERGED' } });
    expect(mockCount).toHaveBeenCalledWith({ where: { state: 'CLOSED' } });
    expect(mockCount).toHaveBeenCalledWith({ where: { state: 'OPENED', canMerge: true } });
    expect(mockCount).toHaveBeenCalledWith({ where: { state: 'OPENED', isDraft: true } });
  });
});
