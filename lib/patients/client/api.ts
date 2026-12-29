import type {
  PatientFilters,
  PatientsResponse,
} from './types';

import type {
  ApiErrorResponse,
} from '@/lib/results/client/types';

/* ============================================================
   ERROR DE API
============================================================ */

export class PatientsApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'PatientsApiError';
  }
}

/* ============================================================
   CONSTRUIR PARÁMETROS
============================================================ */

function buildQuery(
  filters: PatientFilters = {},
): string {
  const params = new URLSearchParams();

  if (filters.search?.trim()) {
    params.set(
      'search',
      filters.search.trim(),
    );
  }

  if (filters.status) {
    params.set('status', filters.status);
  }

  if (filters.limit !== undefined) {
    params.set(
      'limit',
      String(filters.limit),
    );
  }

  if (filters.offset !== undefined) {
    params.set(
      'offset',
      String(filters.offset),
    );
  }

  const query = params.toString();

  return query ? `?${query}` : '';
}

/* ============================================================
   CONSULTAR PACIENTES
============================================================ */

export async function getAdminPatients(
  filters: PatientFilters = {},
  signal?: AbortSignal,
): Promise<PatientsResponse> {

  const response = await fetch(
    `/api/admin/patients${buildQuery(filters)}`,
    {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      signal,
    },
  );

  const payload = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    const error = payload as ApiErrorResponse | null;

    throw new PatientsApiError(
      error?.error?.message ??
        'No fue posible consultar los pacientes.',
      response.status,
      error?.error?.details,
    );
  }

  if (
    !payload ||
    !Array.isArray(payload.data) ||
    !payload.pagination ||
    typeof payload.pagination.limit !== 'number' ||
    typeof payload.pagination.offset !== 'number' ||
    typeof payload.pagination.hasMore !== 'boolean'
  ) {
    throw new PatientsApiError(
      'El servidor devolvió una respuesta inválida.',
      response.status,
    );
  }

  return payload as PatientsResponse;
}