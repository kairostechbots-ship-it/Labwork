import { and, eq, exists } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/guard';
import { getDb } from '@/lib/db';
import { labResults, users } from '@/lib/db/schema';
import {
  nextResultVersion, requireSameOrigin, ResultApiError, resultApi, resultId, resultPatientFields,
  resultStaffRoles, staffResultFields, staffResultScope, updateResultSchema, validateResultLinks,
} from '@/lib/results/api';

type Context = { params: Promise<{ id: string }> };
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: Context) {
  return resultApi(async () => {
    const access = await requireUser(resultStaffRoles);
    if (access.response) return access.response;

    const id = resultId.parse((await params).id);
    const [data] = await getDb().select({ ...staffResultFields, patient: resultPatientFields })
      .from(labResults).leftJoin(users, eq(labResults.patientId, users.id))
      .where(and(eq(labResults.id, id), staffResultScope(access.user))).limit(1);
    if (!data) throw new ResultApiError('Resultado no encontrado.', 404);
    return NextResponse.json({ data });
  });
}

export async function PATCH(request: Request, { params }: Context) {
  return resultApi(async () => {
    requireSameOrigin(request);
    const access = await requireUser(resultStaffRoles);
    if (access.response) return access.response;

    const id = resultId.parse((await params).id);
    const input = updateResultSchema.parse(await request.json());
    const db = getDb();
    const scope = and(eq(labResults.id, id), staffResultScope(access.user));
    const [current] = await db.select(staffResultFields).from(labResults).where(scope).limit(1);
    if (!current) throw new ResultApiError('Resultado no encontrado.', 404);
    if (current.version !== input.version) {
      throw new ResultApiError('El resultado cambió. Vuelve a cargarlo antes de continuar.', 409);
    }

    if (current.status === 'revoked' || (input.action !== 'revoke' && current.status !== 'draft')) {
      throw new ResultApiError('La acción no está permitida en el estado actual.', 409);
    }

    const now = new Date();
    const changes = { updatedAt: now, version: nextResultVersion };
    const where = and(scope, eq(labResults.version, input.version));
    let update;
    switch (input.action) {
      case 'link':
        await validateResultLinks(current.branchId, input.patientId, input.appointmentId);
        update = db.update(labResults).set({
          ...changes, patientId: input.patientId, appointmentId: input.appointmentId,
        }).where(where);
        break;
      case 'publish': {
        if (!current.patientId) throw new ResultApiError('Vincula una cuenta de paciente antes de publicar.', 422);
        const activePatient = db.select({ id: users.id }).from(users).where(and(
          eq(users.id, current.patientId), eq(users.role, 'patient'), eq(users.isActive, true),
        ));
        const [patient] = await activePatient.limit(1);
        if (!patient) throw new ResultApiError('El paciente necesita una cuenta activa para recibir el resultado.', 422);
        update = db.update(labResults).set({
          ...changes, status: 'published', publishedAt: now, publishedBy: access.user.id,
        }).where(and(where, exists(activePatient)));
        break;
      }
      case 'revoke':
        update = db.update(labResults).set({
          ...changes, status: 'revoked', revokedAt: now, revokedBy: access.user.id, revocationReason: input.reason,
        }).where(where);
        break;
    }
    const [data] = await update.returning(staffResultFields);
    if (!data) throw new ResultApiError('El resultado cambió. Vuelve a cargarlo antes de continuar.', 409);
    return NextResponse.json({ data });
  });
}
