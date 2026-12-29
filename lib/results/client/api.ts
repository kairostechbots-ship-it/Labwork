import type {
  AdminResult,
  AdminResultDetail,
  ApiResponse,
  ApiErrorResponse,
  PaginatedResults,
  PatientResult,
  ResultBranch,
  ResultPatient,
  ResultFilters,
  PatientLookupInput,
  ResultUploadInput,
  ResultUpdateInput,
} from './types';

export class ResultsApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ResultsApiError';
  }
}

// ==========================================
// PETICIONES GENERALES
// ==========================================

async function request<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    cache: 'no-store',
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = payload as ApiErrorResponse | null;

    throw new ResultsApiError(
      error?.error?.message ??
        'No fue posible completar la solicitud.',
      response.status,
      error?.error?.details,
    );
  }

  if (payload === null) {
    throw new ResultsApiError(
      'El servidor devolvió una respuesta inválida.',
      response.status,
    );
  }

  return payload as T;
}

function jsonOptions(
  method: 'POST' | 'PATCH',
  body: unknown,
): RequestInit {
  return {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  };
}

function buildQuery(
  filters: ResultFilters = {},
): string {
  const params = new URLSearchParams();

  if (filters.branchId) {
    params.set('branchId', filters.branchId);
  }

  if (filters.patientId) {
    params.set('patientId', filters.patientId);
  }

  if (filters.externalFolio?.trim()) {
    params.set(
      'externalFolio',
      filters.externalFolio.trim(),
    );
  }

  if (filters.status) {
    params.set('status', filters.status);
  }

  if (filters.limit !== undefined) {
    params.set('limit', String(filters.limit));
  }

  if (filters.offset !== undefined) {
    params.set('offset', String(filters.offset));
  }

  const query = params.toString();

  return query ? `?${query}` : '';
}

// ==========================================
// ADMINISTRACIÓN
// ==========================================

// Obtener sucursales disponibles
export async function getResultBranches(
  signal?: AbortSignal,
): Promise<ResultBranch[]> {
  const response = await request<
    ApiResponse<ResultBranch[]>
  >('/api/admin/results/branches', {
    signal,
  });

  return response.data;
}

// Buscar paciente por correo y fecha de nacimiento
export async function lookupResultPatient(
  input: PatientLookupInput,
  signal?: AbortSignal,
): Promise<ResultPatient> {
  const response = await request<
    ApiResponse<ResultPatient>
  >('/api/admin/results/patient-lookup', {
    ...jsonOptions('POST', input),
    signal,
  });

  return response.data;
}

// Listar resultados administrativos
export async function getAdminResults(
  filters: ResultFilters = {},
  signal?: AbortSignal,
): Promise<PaginatedResults<AdminResult>> {
  return request<PaginatedResults<AdminResult>>(
    `/api/admin/results${buildQuery(filters)}`,
    { signal },
  );
}

// Obtener detalle de un resultado
export async function getAdminResult(
  id: string,
  signal?: AbortSignal,
): Promise<AdminResultDetail> {
  const response = await request<
    ApiResponse<AdminResultDetail>
  >(`/api/admin/results/${encodeURIComponent(id)}`, {
    signal,
  });

  return response.data;
}

// Cargar un resultado PDF
export async function uploadResult(
  input: ResultUploadInput,
): Promise<AdminResult> {
  const form = new FormData();

  form.set('id', input.id);
  form.set('branchId', input.branchId);
  form.set('title', input.title.trim());
  form.set('externalFolio', input.externalFolio.trim());
  form.set('resultDate', input.resultDate);
  form.set('file', input.file);

  if (input.patientId) {
    form.set('patientId', input.patientId);
  }

  if (input.appointmentId) {
    form.set('appointmentId', input.appointmentId);
  }

  const response = await request<
    ApiResponse<AdminResult>
  >('/api/admin/results', {
    method: 'POST',
    body: form,
  });

  return response.data;
}

// Actualizar un resultado
export async function updateResult(
  id: string,
  input: ResultUpdateInput,
): Promise<AdminResult> {
  const response = await request<
    ApiResponse<AdminResult>
  >(
    `/api/admin/results/${encodeURIComponent(id)}`,
    jsonOptions('PATCH', input),
  );

  return response.data;
}

// Vincular o desvincular paciente
export function linkResultPatient(
  id: string,
  version: number,
  patientId: string | null,
  appointmentId: string | null = null,
): Promise<AdminResult> {
  return updateResult(id, {
    action: 'link',
    version,
    patientId,
    appointmentId,
  });
}

// Publicar resultado
export function publishResult(
  id: string,
  version: number,
): Promise<AdminResult> {
  return updateResult(id, {
    action: 'publish',
    version,
  });
}

// Revocar resultado
export function revokeResult(
  id: string,
  version: number,
  reason: string,
): Promise<AdminResult> {
  return updateResult(id, {
    action: 'revoke',
    version,
    reason: reason.trim(),
  });
}

// URL privada del PDF para administración
export function getAdminResultFileUrl(
  id: string,
  download = false,
): string {
  const url =
    `/api/admin/results/${encodeURIComponent(id)}/file`;

  return download ? `${url}?download=1` : url;
}

// ==========================================
// PORTAL DEL PACIENTE
// ==========================================

// Obtener resultados publicados del paciente
export async function getPatientResults(
  limit = 25,
  offset = 0,
  signal?: AbortSignal,
): Promise<PaginatedResults<PatientResult>> {
  const query = buildQuery({ limit, offset });

  return request<PaginatedResults<PatientResult>>(
    `/api/patients/me/results${query}`,
    { signal },
  );
}

// URL privada del PDF para el paciente
export function getPatientResultFileUrl(
  id: string,
  download = false,
): string {
  const url =
    `/api/patients/me/results/${encodeURIComponent(id)}/file`;

  return download ? `${url}?download=1` : url;
}