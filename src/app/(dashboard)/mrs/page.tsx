import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { MRList } from '@/components/mr/MRList';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type MRState = 'OPENED' | 'MERGED' | 'CLOSED';

export default async function MRPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const session = await auth();
  if (!session) redirect('/login');

  const sp = await searchParams;
  const state: MRState =
    sp.state === 'MERGED' ? 'MERGED' : sp.state === 'CLOSED' ? 'CLOSED' : 'OPENED';

  const mrs = await prisma.mergeRequest.findMany({
    where: { state },
    orderBy: { gitlabUpdatedAt: 'desc' },
  });

  return <MRList initialMrs={mrs} state={state} />;
}
