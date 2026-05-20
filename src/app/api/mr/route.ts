import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const state = sp.get('state') ?? 'OPENED';
  const project = sp.get('project');
  const author = sp.get('author');

  const where: Record<string, unknown> = { state };
  if (project) {
    where.projectName = { contains: project, mode: 'insensitive' };
  }
  if (author) {
    where.authorUsername = { contains: author, mode: 'insensitive' };
  }

  const mrs = await prisma.mergeRequest.findMany({
    where,
    orderBy: { gitlabUpdatedAt: 'desc' },
  });

  return NextResponse.json(mrs);
}
