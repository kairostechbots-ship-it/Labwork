import { and, eq, inArray, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiError } from '@/lib/api';
import { requireUser, requireAppointmentBranchAccess, type UserRole } from '@/lib/auth/guard';
import { getDb } from '@/lib/db';
import { appointments, branches, labResultStatusEnum, labResults, userBranches, users } from '@/lib/db/schema';
import { ResultStorageError, resultStorage } from './storage';

export const resultStaffRoles: UserRole[] = ['admin'];
export const resultId = z.uuid().transform((value) => value.toLowerCase());
const statusSchema = z.enum(labResultStatusEnum.enumValues);
export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
});
export const staffFilters = paginationSchema.extend({
  branchId: resultId.optional(),
  patientId: resultId.optional(),
  externalFolio: z.string().trim().min(1).max(80).optional(),
  status: statusSchema.optional(),
});

const links = {
  patientId: resultId.nullable(),
  appointmentId: resultId.nullable(),
};
export const uploadFields = z.object({
  id: resultId,
  branchId: resultId,
  title: z.string().trim().min(1).max(160),
  externalFolio: z.string().trim().min(1).max(80),
  resultDate: z.iso.date(),
  patientId: links.patientId.default(null),
  appointmentId: links.appointmentId.default(null),
});

const version = z.number().int().min(1).max(2_147_483_647);
export const updateResultSchema = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('link'), version, ...links }),
  z.strictObject({ action: z.literal('publish'), version }),
  z.strictObject({ action: z.literal('revoke'), version, reason: z.string().trim().min(1).max(300) }),
]);

export class ResultApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

export async function resultApi(run: () => Promise<Response>) {
  let response: Response;
  try {
    response = await run();
  } catch (error) {
    if (error instanceof ResultApiError || error instanceof ResultStorageError) {
      response = apiError(error.message, error.status);
    } else if (error instanceof z.ZodError) {
      response = apiError('Los datos enviados no son válidos.', 422, error.flatten());
    } else if (error instanceof SyntaxError) {
      response = apiError('El cuerpo JSON no es válido.', 400);
    } else {
      // Database exceptions can include query parameters with patient information.
      console.error('Error interno en la API de resultados.');
      response = apiError('No fue posible completar la operación.', 500);
    }
  }
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export function requireSameOrigin(request: Request) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    throw new ResultApiError('Origen de la solicitud no permitido.', 403);
  }
}

export const resultPatientFields = {
  id: users.id,
  name: users.name,
  email: users.email,
  birthDate: users.birthDate,
  isActive: users.isActive,
};

export async function requireResultBranchAccess(
  branchId: string,
) {
  const access = await requireUser(resultStaffRoles);

  if (access.response) {
    return access;
  }

  const branchAccess =
    await requireAppointmentBranchAccess(branchId);

  if (branchAccess.response) {
    return branchAccess;
  }

  const [branch] = await getDb()
    .select({
      id: branches.id,
    })
    .from(branches)
    .where(eq(branches.id, branchId))
    .limit(1);

  if (!branch) {
    throw new ResultApiError(
      'Sucursal no encontrada.',
      404,
    );
  }

  return branchAccess;
}

export function staffBranchScope(
  branchColumn: typeof labResults.branchId | typeof branches.id,
  user: { id: string; role: UserRole },
) {
  if (user.role === 'admin') return undefined;

  return inArray(branchColumn, getDb().select({ id: userBranches.branchId }).from(userBranches)
    .where(eq(userBranches.userId, user.id)));
}

export function staffResultScope(user: { id: string; role: UserRole }) {
  return staffBranchScope(labResults.branchId, user);
}

export async function validateResultLinks(
  branchId: string,
  patientId: string | null,
  appointmentId: string | null,
) {
  const db = getDb();
  if (patientId) {
    const [patient] = await db.select({ id: users.id }).from(users)
      .where(and(eq(users.id, patientId), eq(users.role, 'patient'))).limit(1);
    if (!patient) throw new ResultApiError('La cuenta del paciente no existe.', 422);
  }
  if (appointmentId) {
    const [appointment] = patientId ? await db.select({ id: appointments.id }).from(appointments)
      .where(and(
        eq(appointments.id, appointmentId),
        eq(appointments.userId, patientId),
        eq(appointments.branchId, branchId),
      )).limit(1) : [];
    if (!appointment) {
      throw new ResultApiError('La cita debe pertenecer al paciente y a la sucursal del resultado.', 422);
    }
  }
}

export const patientResultFields = {
  id: labResults.id,
  title: labResults.title,
  externalFolio: labResults.externalFolio,
  resultDate: labResults.resultDate,
  branchId: labResults.branchId,
  appointmentId: labResults.appointmentId,
  sizeBytes: labResults.sizeBytes,
  publishedAt: labResults.publishedAt,
};

export const staffResultFields = {
  ...patientResultFields,
  patientId: labResults.patientId,
  status: labResults.status,
  version: labResults.version,
  uploadedBy: labResults.uploadedBy,
  publishedBy: labResults.publishedBy,
  revokedBy: labResults.revokedBy,
  createdAt: labResults.createdAt,
  updatedAt: labResults.updatedAt,
  revokedAt: labResults.revokedAt,
  revocationReason: labResults.revocationReason,
};

export const nextResultVersion = sql<number>`${labResults.version} + 1`;

export function resultPage<T>(rows: T[], { limit, offset }: { limit: number; offset: number }) {
  return NextResponse.json({
    data: rows.slice(0, limit),
    pagination: { limit, offset, hasMore: rows.length > limit },
  });
}

export async function resultPdfResponse(request: Request, id: string, sizeBytes: number) {
  const upstream = await resultStorage()(id);
  const storedSize = upstream.headers.get('Content-Length');
  if (storedSize !== null && Number(storedSize) !== sizeBytes) {
    await upstream.body?.cancel();
    throw new ResultStorageError(502);
  }
  const disposition = new URL(request.url).searchParams.get('download') === '1' ? 'attachment' : 'inline';
  return new Response(upstream.body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Length': String(sizeBytes),
      'Content-Disposition': `${disposition}; filename="resultado-${id}.pdf"`,
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'self'",
      'Referrer-Policy': 'no-referrer',
    },
  });
}
