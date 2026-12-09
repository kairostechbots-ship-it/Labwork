import { asc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/guard';
import { getDb } from '@/lib/db';
import { branches } from '@/lib/db/schema';
import { resultApi, resultStaffRoles, staffBranchScope } from '@/lib/results/api';

export const dynamic = 'force-dynamic';

export async function GET() {
  return resultApi(async () => {
    const access = await requireUser(resultStaffRoles);
    if (access.response) return access.response;

    const data = await getDb().select({ id: branches.id, name: branches.name, isActive: branches.isActive })
      .from(branches).where(staffBranchScope(branches.id, access.user)).orderBy(asc(branches.name));
    return NextResponse.json({ data });
  });
}
