import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

// Mocks
vi.mock('@/lib/auth', () => ({
  auth: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    mergeRequest: {
      findMany: vi.fn(),
    },
  },
}));

import { GET } from '../route';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const mockAuth = vi.mocked(auth);
const mockFindMany = vi.mocked(prisma.mergeRequest.findMany);

beforeEach(() => {
  vi.resetAllMocks();
});

function makeRequest(params: Record<string, string> = {}) {
  const url = new URL('http://localhost/api/mr');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new NextRequest(url);
}

const fakeMr = {
  id: '1',
  title: 'Test MR',
  state: 'OPENED',
  gitlabUpdatedAt: new Date(),
};

describe('GET /api/mr', () => {
  it('returns 401 when not authenticated', async () => {
    mockAuth.mockResolvedValue(null as any);
    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe('Unauthorized');
  });

  it('returns merge requests with default state OPENED', async () => {
    mockAuth.mockResolvedValue({ user: { id: '1' } } as any);
    mockFindMany.mockResolvedValue([fakeMr] as any);

    const res = await GET(makeRequest());
    expect(res.status).toBe(200);
    expect(mockFindMany).toHaveBeenCalledWith({
      where: { state: 'OPENED' },
      orderBy: { gitlabUpdatedAt: 'desc' },
    });

    const body = await res.json();
    expect(body).toHaveLength(1);
    expect(body[0].title).toBe('Test MR');
  });

  it('adds projectName filter when project param is provided;', async () => {
    mockAuth.mockResolvedValue({ user: { id: '1' } } as any);
    mockFindMany.mockResolvedValue([] as any);

    await GET(makeRequest({ project: 'my-app' }));
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          projectName: { contains: 'my-app', mode: 'insensitive' },
        }),
      })
    );
  });

  it('adds authorUsername filter when author param is provided', async () => {
    mockAuth.mockResolvedValue({ user: { id: '1' } } as any);
    mockFindMany.mockResolvedValue([] as any);

    await GET(makeRequest({ author: 'john' }));
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          authorUsername: { contains: 'john', mode: 'insensitive' },
        }),
      })
    );
  });

  it('combines state, project and author filters', async () => {
    mockAuth.mockResolvedValue({ user: { id: '1' } } as any);
    mockFindMany.mockResolvedValue([] as any);

    await GET(makeRequest({ state: 'OPENED', project: 'frontend', author: 'alice' }));
    expect(mockFindMany).toHaveBeenCalledWith({
      where: {
        state: 'OPENED',
        projectName: { contains: 'frontend', mode: 'insensitive' },
        authorUsername: { contains: 'alice', mode: 'insensitive' },
      },
      orderBy: { gitlabUpdatedAt: 'desc' },
    });
  });
});
