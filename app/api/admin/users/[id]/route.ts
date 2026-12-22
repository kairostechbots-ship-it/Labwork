import { hash } from 'bcryptjs';
import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { apiError, handleApiError } from '@/lib/api';
import { requireUser } from '@/lib/auth/guard';
import { getDb } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { userUpdateSchema } from '@/lib/validators';

type Context = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(
  request: Request,
  { params }: Context,
) {
  try {
    const access = await requireUser(['admin']);

    if ('response' in access) {
      return access.response;
    }

    const { id } = await params;

    // Validar identificador
    if (!z.string().uuid().safeParse(id).success) {
      return apiError(
        'El identificador del usuario no es válido.',
        400,
      );
    }

    // Validar datos recibidos
    const input = userUpdateSchema.parse(
      await request.json(),
    );

    // Evitar que un administrador desactive
    // su propia cuenta.
    if (
      id === access.user.id &&
      input.isActive === false
    ) {
      return apiError(
        'No puedes desactivar tu propia cuenta.',
        422,
      );
    }

    // Preparar únicamente los campos permitidos
    const changes: {
      name?: string;
      email?: string;
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    if (input.name !== undefined) {
      changes.name = input.name;
    }

    if (input.email !== undefined) {
      changes.email = input.email;
    }

    if (input.isActive !== undefined) {
      changes.isActive = input.isActive;
    }

    if (input.password !== undefined) {
      changes.passwordHash = await hash(
        input.password,
        12,
      );
    }

    // Evitar actualizaciones vacías
    if (Object.keys(changes).length === 0) {
      return apiError(
        'No se proporcionaron cambios para actualizar.',
        422,
      );
    }

    // Actualizar exclusivamente administradores
    const [data] = await getDb()
      .update(users)
      .set({
        ...changes,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(users.id, id),
          eq(users.role, 'admin'),
        ),
      )
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
      });

    if (!data) {
      return apiError(
        'Administrador no encontrado.',
        404,
      );
    }

    return NextResponse.json(
      { data },
      {
        headers: {
          'Cache-Control': 'private, no-store',
        },
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}