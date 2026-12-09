import { and, desc, eq } from 'drizzle-orm';
import { requireUser } from '@/lib/auth/guard';
import { getDb } from '@/lib/db';
import { labResults } from '@/lib/db/schema';
import { paginationSchema, patientResultFields, resultApi, resultPage } from '@/lib/results/api';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return resultApi(async () => {
    const access = await requireUser(['patient']);
    if (access.response) return access.response;

    const page = paginationSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const rows = await getDb().select(patientResultFields).from(labResults)
      .where(and(eq(labResults.patientId, access.user.id), eq(labResults.status, 'published')))
      .orderBy(desc(labResults.publishedAt), desc(labResults.id))
      .limit(page.limit + 1).offset(page.offset);
    return resultPage(rows, page);
  });
}
