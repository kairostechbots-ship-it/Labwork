import { and, desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/guard';
import { getDb } from '@/lib/db';
import { labResults } from '@/lib/db/schema';
import {
  nextResultVersion, requireResultBranchAccess, requireSameOrigin, ResultApiError, resultApi, resultPage,
  resultStaffRoles, staffFilters, staffResultFields, staffResultScope, uploadFields, validateResultLinks,
} from '@/lib/results/api';
import { resultStorage } from '@/lib/results/storage';
import { readResultForm, resultUploadFingerprint } from '@/lib/results/upload';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return resultApi(async () => {
    const access = await requireUser(resultStaffRoles);
    if (access.response) return access.response;

    const filters = staffFilters.parse(Object.fromEntries(new URL(request.url).searchParams));
    const rows = await getDb().select(staffResultFields).from(labResults)
      .where(and(
        staffResultScope(access.user),
        filters.branchId ? eq(labResults.branchId, filters.branchId) : undefined,
        filters.patientId ? eq(labResults.patientId, filters.patientId) : undefined,
        filters.externalFolio ? eq(labResults.externalFolio, filters.externalFolio) : undefined,
        filters.status ? eq(labResults.status, filters.status) : undefined,
      ))
      .orderBy(desc(labResults.createdAt), desc(labResults.id))
      .limit(filters.limit + 1).offset(filters.offset);
    return resultPage(rows, filters);
  });
}

export async function POST(request: Request) {
  return resultApi(async () => {
    requireSameOrigin(request);
    const access = await requireUser(resultStaffRoles);
    if (access.response) return access.response;

    const { form, buffer } = await readResultForm(request);
    const input = uploadFields.parse(Object.fromEntries(form));
    const branchAccess = await requireResultBranchAccess(input.branchId);
    if (branchAccess.response) return branchAccess.response;

    const db = getDb();
    const uploadFingerprint = await resultUploadFingerprint(input, buffer);
    let [current] = await db.select({
      ...staffResultFields,
      uploadFingerprint: labResults.uploadFingerprint,
    }).from(labResults).where(eq(labResults.id, input.id)).limit(1);

    let created = false;
    if (!current) {
      resultStorage(); // Validate settings before creating an upload record.
      await validateResultLinks(input.branchId, input.patientId, input.appointmentId);
      const [record] = await db.insert(labResults).values({
        ...input, uploadFingerprint, sizeBytes: buffer.byteLength, uploadedBy: access.user.id,
      }).onConflictDoNothing().returning();
      created = Boolean(record);
      [current] = record ? [record] : await db.select({
        ...staffResultFields,
        uploadFingerprint: labResults.uploadFingerprint,
      }).from(labResults).where(eq(labResults.id, input.id)).limit(1);
    }

    if (!current || current.uploadedBy !== branchAccess.user.id || current.uploadFingerprint !== uploadFingerprint) {
      throw new ResultApiError('El identificador de carga ya está en uso.', 409);
    }
    if (current.status === 'revoked') throw new ResultApiError('Esta carga fue revocada.', 409);

    if (current.status === 'uploading') {
      const upstream = await resultStorage()(input.id, buffer);
      await upstream.body?.cancel();
      await db.update(labResults).set({
        status: 'draft', version: nextResultVersion, updatedAt: new Date(),
      }).where(and(eq(labResults.id, input.id), eq(labResults.status, 'uploading')));
    }

    const [data] = await db.select(staffResultFields).from(labResults)
      .where(and(eq(labResults.id, input.id), staffResultScope(access.user))).limit(1);
    if (!data || data.status === 'revoked') throw new ResultApiError('La carga ya no está disponible.', 409);
    return NextResponse.json({ data }, { status: created ? 201 : 200 });
  });
}
