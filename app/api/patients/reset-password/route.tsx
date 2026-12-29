
import { createElement } from 'react';
import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { sql } from 'drizzle-orm';
import { z } from 'zod';

import { getDb } from '@/lib/db';

import {
  users,
  passwordResetTokens,
} from '@/lib/db/schema';

import {
  checkAuthIpRateLimit,
  checkAuthAccountRateLimit,
} from '@/lib/auth/rate-limit';

import {
  hashPasswordResetToken,
} from '@/lib/auth/password-reset';

import { sendEmail } from '@/lib/email/resend';

import PasswordChanged from '@/emails/auth/PasswordChanged';

export const dynamic = 'force-dynamic';

// ============================================================
// VALIDACIÓN DE DATOS
// ============================================================

const resetPasswordSchema = z.object({

  token: z
    .string()
    .regex(/^[a-f0-9]{64}$/),

  password: z
    .string()
    .min(12)
    .max(72)
    .refine(
      (value) =>
        new TextEncoder().encode(value).length <= 72,
    ),

  locale: z
    .enum(['es', 'en'])
    .default('es'),

}).strict();

// ============================================================
// RESPUESTAS DE ERROR
// ============================================================

function errorResponse(
  code: string,
  message: string,
  status: number,
) {

  return NextResponse.json(
    {
      success: false,
      code,
      message,
    },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}

// ============================================================
// TOKEN INVÁLIDO O EXPIRADO
// ============================================================

function invalidTokenResponse() {

  return errorResponse(
    'INVALID_OR_EXPIRED_TOKEN',
    'El enlace de recuperación no es válido o ha expirado.',
    400,
  );
}

// ============================================================
// RESTABLECER CONTRASEÑA
// ============================================================

export async function POST(request: Request) {

  try {

    // ========================================================
    // VALIDAR ORIGEN
    // ========================================================

    const origin = request.headers.get('origin');

    if (
      origin &&
      origin !== new URL(request.url).origin
    ) {

      return errorResponse(
        'INVALID_REQUEST',
        'Solicitud no permitida.',
        403,
      );
    }

    // ========================================================
    // RATE LIMIT POR IP
    // ========================================================

    const ipRateLimit =
      await checkAuthIpRateLimit(
        request,
        'confirmPasswordReset',
      );

    if (!ipRateLimit.allowed) {

      return errorResponse(
        'RATE_LIMITED',
        'Demasiados intentos. Intenta nuevamente más tarde.',
        429,
      );
    }

    // ========================================================
    // VALIDAR CONTENT TYPE
    // ========================================================

    const contentType = request.headers
      .get('content-type')
      ?.split(';')[0]
      .trim()
      .toLowerCase();

    if (contentType !== 'application/json') {

      return errorResponse(
        'INVALID_CONTENT_TYPE',
        'Formato de solicitud no permitido.',
        415,
      );
    }

    // ========================================================
    // LEER Y VALIDAR DATOS
    // ========================================================

    const body = await request
      .json()
      .catch(() => null);

    const parsed =
      resetPasswordSchema.safeParse(body);

    if (!parsed.success) {

      return errorResponse(
        'INVALID_DATA',
        'Los datos proporcionados no son válidos.',
        400,
      );
    }

    const {
      token,
      password,
      locale,
    } = parsed.data;

    // ========================================================
    // GENERAR HASH DEL TOKEN
    // ========================================================

    const tokenHash =
      hashPasswordResetToken(token);

    const db = getDb();

    // ========================================================
    // BUSCAR TOKEN Y PACIENTE
    // ========================================================

    const tokenResult = await db.execute(sql`

      SELECT
        u.id,
        u.email,
        u.session_version

      FROM ${passwordResetTokens} AS t

      INNER JOIN ${users} AS u
        ON u.id = t.user_id

      WHERE
        t.token_hash = ${tokenHash}

        AND t.used_at IS NULL

        AND t.expires_at > NOW()

        AND t.email = u.email

        AND t.session_version = u.session_version

        AND u.role = 'patient'

        AND u.is_active = true

        AND u.pending_email_verification = false

        AND u.email_verified_at IS NOT NULL

      LIMIT 1

    `);

    const patient = tokenResult.rows[0];

    if (!patient) {
      return invalidTokenResponse();
    }

    const patientId =
      String(patient.id);

    const patientEmail =
      String(patient.email);

    const sessionVersion =
      Number(patient.session_version);

    // ========================================================
    // RATE LIMIT POR PACIENTE
    // ========================================================

    const accountRateLimit =
      await checkAuthAccountRateLimit(
        'confirmPasswordReset',
        patientId,
      );

    if (!accountRateLimit.allowed) {

      return errorResponse(
        'RATE_LIMITED',
        'Demasiados intentos. Intenta nuevamente más tarde.',
        429,
      );
    }

    // ========================================================
    // GENERAR HASH DE LA NUEVA CONTRASEÑA
    // ========================================================

    const passwordHash = await hash(
      password,
      12,
    );

    // ========================================================
    // ACTUALIZACIÓN ATÓMICA
    //
    // 1. Actualizar contraseña.
    // 2. Incrementar versión de sesión.
    // 3. Invalidar tokens de recuperación.
    // ========================================================

    const updateResult = await db.execute(sql`

      WITH updated_user AS (

        UPDATE ${users} AS u

        SET
          password_hash = ${passwordHash},

          session_version =
            u.session_version + 1,

          updated_at = NOW()

        WHERE
          u.id = ${patientId}::uuid

          AND u.email = ${patientEmail}

          AND u.session_version = ${sessionVersion}

          AND u.role = 'patient'

          AND u.is_active = true

          AND u.pending_email_verification = false

          AND u.email_verified_at IS NOT NULL

          AND EXISTS (

            SELECT 1

            FROM ${passwordResetTokens} AS t

            WHERE
              t.user_id = u.id

              AND t.email = u.email

              AND t.token_hash = ${tokenHash}

              AND t.session_version =
                u.session_version

              AND t.used_at IS NULL

              AND t.expires_at >
                clock_timestamp()

          )

        RETURNING
          u.id,
          u.name,
          u.email,
          u.session_version

      ),

      invalidated_tokens AS (

        UPDATE ${passwordResetTokens} AS t

        SET
          used_at = NOW()

        FROM updated_user AS u

        WHERE
          t.user_id = u.id

          AND t.used_at IS NULL

        RETURNING t.id

      )

      SELECT
        id,
        name,
        email,
        session_version

      FROM updated_user

    `);

    const updatedPatient =
      updateResult.rows[0];

    if (!updatedPatient) {
      return invalidTokenResponse();
    }

    // ========================================================
    // NOTIFICAR CAMBIO DE CONTRASEÑA
    //
    // El cambio ya fue confirmado en la base de datos.
    // Si falla el correo, no se revierte la contraseña.
    // ========================================================

    try {

      const appUrl = process.env.APP_URL;

      if (!appUrl) {

        throw new Error(
          'APP_URL no está configurada.',
        );
      }

      const loginUrl = new URL(
        '/iniciar-sesion',
        appUrl,
      );

      const isLocalDevelopment =
        loginUrl.protocol === 'http:' &&
        loginUrl.hostname === 'localhost' &&
        process.env.NODE_ENV !== 'production';

      if (
        loginUrl.protocol !== 'https:' &&
        !isLocalDevelopment
      ) {

        throw new Error(
          'APP_URL no es segura.',
        );
      }

      await sendEmail({

        to: String(updatedPatient.email),

        subject:
          locale === 'en'
            ? 'Lab-Work | Your password has been updated'
            : 'Lab-Work | Tu contraseña ha sido actualizada',

        react: createElement(
          PasswordChanged,
          {

            patientName:
              String(updatedPatient.name),

            loginUrl:
              loginUrl.toString(),

            locale,

            baseUrl:
              'https://labworkanalisisclinicos.com',

          },
        ),

      });

    } catch (error) {

  console.error(
    '[PasswordChanged] Error al enviar la notificación:',
    error instanceof Error
      ? {
          name: error.name,
          message: error.message,
        }
      : 'Error desconocido',
  );

}
    // ========================================================
    // RESPUESTA EXITOSA
    // ========================================================

    return NextResponse.json(
      {

        success: true,

        code: 'PASSWORD_RESET_SUCCESS',

        message:
          'Tu contraseña se ha actualizado correctamente.',

      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );

  } catch {

    console.error(
      'Error al restablecer la contraseña del paciente.',
    );

    return errorResponse(
      'PASSWORD_RESET_ERROR',
      'No fue posible restablecer la contraseña.',
      500,
    );

  }
}
