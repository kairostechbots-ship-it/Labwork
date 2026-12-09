import { and, eq, inArray } from 'drizzle-orm';
import { requireUser } from '@/lib/auth/guard';
import { getDb } from '@/lib/db';
import { labResults } from '@/lib/db/schema';
import { ResultApiError, resultApi, resultId, resultPdfResponse, resultStaffRoles, staffResultScope } from '@/lib/results/api';

type Context = { params: Promise<{ id: string }> };
export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: Context) {
  return resultApi(async () => {
    const access = await requireUser(resultStaffRoles);
    if (access.response) return access.response;

    const id = resultId.parse((await params).id);
    const [result] = await getDb().select({ sizeBytes: labResults.sizeBytes }).from(labResults)
      .where(and(
        eq(labResults.id, id),
        inArray(labResults.status, ['draft', 'published']),
        staffResultScope(access.user),
      )).limit(1);
    if (!result) throw new ResultApiError('Archivo de resultado no encontrado.', 404);
    return resultPdfResponse(request, id, result.sizeBytes);
  });
}
