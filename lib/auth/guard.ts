
import 'server-only';

import { and, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import type { NextResponse } from 'next/server';

import { auth } from '@/auth';
import { apiError } from '@/lib/api';
import { getDb } from '@/lib/db';

import {
  users,
  userRoleEnum,
  userBranches,
} from '@/lib/db/schema';

/* ============================================================
   TIPOS
============================================================ */

export type UserRole =
  (typeof userRoleEnum.enumValues)[number];

type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  birthDate: string | null;
};

type AccessResult =
  | {
      user: CurrentUser;
      response?: never;
    }
  | {
      response: NextResponse;
      user?: never;
    };

/* ============================================================
   OBTENER USUARIO AUTENTICADO
============================================================ */

async function getCurrentUser(): Promise<CurrentUser | null> {

  const session = await auth();

  /* VALIDAR SESIÓN */

  if (!session?.user?.id) {
    return null;
  }

  /* VALIDAR VERSIÓN DEL JWT */

  const sessionVersion =
    session.user.sessionVersion;

  if (
    typeof sessionVersion !== 'number' ||
    !Number.isSafeInteger(sessionVersion) ||
    sessionVersion < 1
  ) {
    return null;
  }

  /* CONSULTAR ESTADO ACTUAL EN NEON */

  const [user] = await getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      birthDate: users.birthDate,

      sessionVersion:
        users.sessionVersion,

      pendingEmailVerification:
        users.pendingEmailVerification,
    })
    .from(users)
    .where(
      eq(users.id, session.user.id),
    )
    .limit(1);

  /* VALIDAR EXISTENCIA */

  if (!user) {
    return null;
  }

  /* VALIDAR VERSIÓN DE SESIÓN */

  if (
    user.sessionVersion !== sessionVersion
  ) {
    return null;
  }

  /* VALIDAR VERIFICACIÓN PENDIENTE */

  if (user.pendingEmailVerification) {
    return null;
  }

  /* DEVOLVER USUARIO */

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    birthDate: user.birthDate,
  };
}

/* ============================================================
   PROTEGER ENDPOINTS
============================================================ */

export async function requireUser(
  allowedRoles?: UserRole[],
): Promise<AccessResult> {

  const user = await getCurrentUser();

  if (!user) {
    return {
      response: apiError(
        'No autenticado.',
        401,
      ),
    };
  }

  if (!user.isActive) {
    return {
      response: apiError(
        'La cuenta no está activa.',
        401,
      ),
    };
  }

  /* VALIDAR PERMISOS */

  if (
    allowedRoles &&
    !allowedRoles.includes(user.role)
  ) {
    return {
      response: apiError(
        'No tienes permisos para esta operación.',
        403,
      ),
    };
  }

  return { user };
}

/* ============================================================
   PROTEGER PÁGINAS
============================================================ */

export async function requirePageUser(
  allowedRoles?: UserRole[],
): Promise<CurrentUser> {

  const user = await getCurrentUser();

  if (!user?.isActive) {
    redirect('/iniciar-sesion');
  }

  /* VALIDAR PERMISOS */

  if (
    allowedRoles &&
    !allowedRoles.includes(user.role)
  ) {
    redirect(
      user.role === 'patient'
        ? '/mi-cuenta'
        : '/admin',
    );
  }

  return user;
}

/* ============================================================
   VALIDAR ACCESO A SUCURSALES
============================================================ */

export async function requireAppointmentBranchAccess(
  branchId: string,
): Promise<AccessResult> {

  const access = await requireUser([
    'admin',
    'receptionist',
  ]);

  if (access.response) {
    return access;
  }

  const user = access.user;

  /* ADMINISTRADOR GENERAL */

  if (user.role === 'admin') {
    return { user };
  }

  /* VALIDAR ASIGNACIÓN DEL RECEPCIONISTA */

  const [assignment] = await getDb()
    .select({
      userId: userBranches.userId,
    })
    .from(userBranches)
    .where(
      and(
        eq(userBranches.userId, user.id),
        eq(userBranches.branchId, branchId),
      ),
    )
    .limit(1);

  if (!assignment) {
    return {
      response: apiError(
        'No tienes permisos para administrar esta sucursal.',
        403,
      ),
    };
  }

  return { user };
}
