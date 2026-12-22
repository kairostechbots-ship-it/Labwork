import type {
  AdminUser,
  StaffUser,
  ApiResponse,
  UserCreateInput,
  UserUpdateInput,
  UserMutationResponse,
} from './types';

export class UsersApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'UsersApiError';
  }
}

/* ============================================================
   CLIENTE HTTP
============================================================ */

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
    const message =
      typeof payload?.error === 'string'
        ? payload.error
        : payload?.error?.message ??
          payload?.message ??
          'No fue posible completar la operación.';

    throw new UsersApiError(
      message,
      response.status,
      payload?.error?.details ?? payload?.details,
    );
  }

  if (payload === null) {
    throw new UsersApiError(
      'El servidor devolvió una respuesta inválida.',
      response.status,
    );
  }

  return payload as T;
}

/* ============================================================
   CONFIGURACIÓN JSON
============================================================ */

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

/* ============================================================
   CONSULTAR PERSONAL
============================================================ */

export async function getAdminUsers(
  signal?: AbortSignal,
): Promise<StaffUser[]> {
  const response = await request<ApiResponse<AdminUser[]>>(
    '/api/admin/users',
    {
      method: 'GET',
      signal,
    },
  );

  if (!Array.isArray(response.data)) {
    throw new UsersApiError(
      'La respuesta de usuarios no es válida.',
      200,
    );
  }

  // Los pacientes se administran desde su propio módulo.
  return response.data.filter(
    (user): user is StaffUser =>
      user.role === 'admin' ||
      user.role === 'receptionist' ||
      user.role === 'editor',
  );
}

/* ============================================================
   CREAR USUARIO
============================================================ */

export async function createAdminUser(
  input: UserCreateInput,
): Promise<UserMutationResponse> {
  const response = await request<
    ApiResponse<UserMutationResponse>
  >(
    '/api/admin/users',
    jsonOptions('POST', {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
      role: input.role,
      isActive: input.isActive ?? true,
    }),
  );

  return response.data;
}

/* ============================================================
   ACTUALIZAR USUARIO
============================================================ */

export async function updateAdminUser(
  id: string,
  input: UserUpdateInput,
): Promise<UserMutationResponse> {
  const body: UserUpdateInput = {};

  if (input.name !== undefined) {
    body.name = input.name.trim();
  }

  if (input.email !== undefined) {
    body.email = input.email.trim().toLowerCase();
  }

  if (input.password !== undefined) {
    body.password = input.password;
  }

  if (input.role !== undefined) {
    body.role = input.role;
  }

  if (input.isActive !== undefined) {
    body.isActive = input.isActive;
  }

  const response = await request<
    ApiResponse<UserMutationResponse>
  >(
    `/api/admin/users/${encodeURIComponent(id)}`,
    jsonOptions('PATCH', body),
  );

  return response.data;
}

/* ============================================================
   ACTIVAR O DESACTIVAR CUENTA
============================================================ */

export function updateUserStatus(
  id: string,
  isActive: boolean,
): Promise<UserMutationResponse> {
  return updateAdminUser(id, {
    isActive,
  });
}

/* ============================================================
   CAMBIAR CONTRASEÑA
============================================================ */

export function updateUserPassword(
  id: string,
  password: string,
): Promise<UserMutationResponse> {
  return updateAdminUser(id, {
    password,
  });
}