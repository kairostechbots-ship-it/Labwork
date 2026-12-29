import { and, asc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';

import { getDb } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { requireUser } from '@/lib/auth/guard';

import {
  paginationSchema,
  resultApi,
  resultPage,
  resultPatientFields,
} from '@/lib/results/api';

/* ============================================================
   VALIDACIÓN DE FILTROS
============================================================ */

const patientFiltersSchema = paginationSchema.extend({
  search: z.string().trim().max(150).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

/* ============================================================
   CONSULTAR PACIENTES
============================================================ */

export async function GET(request: Request) {
  return resultApi(async () => {

    // Solo administradores activos.
    const access = await requireUser(['admin']);

    if (access.response) {
      return access.response;
    }

    /* ========================================================
       OBTENER FILTROS
    ======================================================== */

    const params = new URL(request.url).searchParams;

    const filters = patientFiltersSchema.parse({
      search: params.get('search') ?? undefined,
      status: params.get('status') ?? undefined,
      limit: params.get('limit') ?? undefined,
      offset: params.get('offset') ?? undefined,
    });

    const {
      search,
      status,
      limit,
      offset,
    } = filters;

    /* ========================================================
       CONDICIONES DE BÚSQUEDA
    ======================================================== */

    const searchPattern = search
      ? `%${search.replace(/[\\%_]/g, '\\$&')}%`
      : undefined;

    const conditions = and(

      // Exclusivamente pacientes.
      eq(users.role, 'patient'),

      // Buscar por nombre o correo electrónico.
      searchPattern
        ? or(
            ilike(users.name, searchPattern),
            ilike(users.email, searchPattern),
          )
        : undefined,

      // Filtrar por estado de la cuenta.
      status
        ? eq(users.isActive, status === 'active')
        : undefined,

    );

    /* ========================================================
       CONSULTAR BASE DE DATOS
    ======================================================== */

    const rows = await getDb()
      .select({
        ...resultPatientFields,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(conditions)
      .orderBy(
        asc(users.name),
        asc(users.id),
      )
      .limit(limit + 1)
      .offset(offset);

    /* ========================================================
       RESPUESTA PAGINADA
    ======================================================== */

    return resultPage(rows, {
      limit,
      offset,
    });

  });
}