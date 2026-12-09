import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { users } from '@/lib/db/schema';
import {
  requireResultBranchAccess, requireSameOrigin, ResultApiError, resultApi, resultId, resultPatientFields,
} from '@/lib/results/api';

const lookupSchema = z.strictObject({
  branchId: resultId,
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  birthDate: z.iso.date(),
});

export async function POST(request: Request) {
  return resultApi(async () => {
    requireSameOrigin(request);
    const input = lookupSchema.parse(await request.json());
    const access = await requireResultBranchAccess(input.branchId);
    if (access.response) return access.response;

    const [data] = await getDb().select(resultPatientFields).from(users)
      .where(and(eq(users.role, 'patient'), eq(users.email, input.email), eq(users.birthDate, input.birthDate)))
      .limit(1);
    if (!data) throw new ResultApiError('No se encontró una cuenta con esos datos.', 404);
    return NextResponse.json({ data });
  });
}
