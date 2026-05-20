import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [opened, merged, closed, canMerge, drafts] = await Promise.all([
    prisma.mergeRequest.count({ where: { state: 'OPENED' } }),
    prisma.mergeRequest.count({ where: { state: 'MERGED' } }),
    prisma.mergeRequest.count({ where: { state: 'CLOSED' } }),
    prisma.mergeRequest.count({ where: { state: 'OPENED', canMerge: true } }),
    prisma.mergeRequest.count({ where: { state: 'OPENED', isDraft: true } }),
  ]);

  return NextResponse.json({ opened, merged, closed, canMerge, drafts });
}
