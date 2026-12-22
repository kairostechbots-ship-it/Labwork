
import { createElement } from 'react';
import { NextResponse } from 'next/server';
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
  generatePasswordResetToken,
  buildPasswordResetUrl,
  PASSWORD_RESET_EXPIRATION_MINUTES,
} from '@/lib/auth/password-reset';

import { sendEmail } from '@/lib/email/resend';

import ResetPassword from '@/emails/auth/ResetPassword';

export const dynamic = 'force-dynamic';

// ============================================================
// VALIDACIÓN DE DATOS
// ============================================================

const forgotPasswordSchema = z.object({

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .max(254),

  locale: z
    .enum(['es', 'en'])
    .default('es'),

}).strict();

// ============================================================
// RESPUESTA GENÉRICA
// ============================================================

function acceptedResponse() {

  return NextResponse.json(
    {
      success: true,

      code: 'REQUEST_ACCEPTED',

      message:
        'Si existe una cuenta habilitada para recuperación con ese correo, recibirás las instrucciones para restablecer tu contraseña.',
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}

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
// SOLICITAR RECUPERACIÓN DE CONTRASEÑA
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
        'resetPassword',
      );

    if (!ipRateLimit.allowed) {

      return errorResponse(
        'RATE_LIMITED',
        'Demasiadas solicitudes. Intenta nuevamente más tarde.',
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
    // LEER Y VALIDAR SOLICITUD
    // ========================================================

    const body = await request
      .json()
      .catch(() => null);

    const parsed =
      forgotPasswordSchema.safeParse(body);

    if (!parsed.success) {

      return errorResponse(
        'INVALID_DATA',
        'Los datos proporcionados no son válidos.',
        400,
      );
    }

    const {
      email,
      locale,
    } = parsed.data;

    // ========================================================
    // RATE LIMIT POR CORREO
    // ========================================================

    const accountRateLimit =
      await checkAuthAccountRateLimit(
        'resetPassword',
        email,
      );

    if (!accountRateLimit.allowed) {

      return errorResponse(
        'RATE_LIMITED',
        'Demasiadas solicitudes. Intenta nuevamente más tarde.',
        429,
      );
    }

    // ========================================================
    // GENERAR TOKEN SEGURO
    // ========================================================

    const {
      token,
      tokenHash,
      expiresAt,
    } = generatePasswordResetToken();

    const resetUrl =
      buildPasswordResetUrl(token);

    const db = getDb();

    // ========================================================
    // BUSCAR PACIENTE Y REGISTRAR TOKEN
    // ========================================================

    const result = await db.execute(sql`

      WITH eligible_patient AS (

        SELECT
          u.id,
          u.name,
          u.email,
          u.session_version

        FROM ${users} AS u

        WHERE
          u.email = ${email}

          AND u.role = 'patient'

          AND u.is_active = true

          AND u.pending_email_verification = false

          AND u.email_verified_at IS NOT NULL

        FOR UPDATE

      ),

      created_token AS (

        INSERT INTO ${passwordResetTokens} (
          user_id,
          email,
          token_hash,
          session_version,
          expires_at
        )

        SELECT
          p.id,
          p.email,
          ${tokenHash},
          p.session_version,
          ${expiresAt.toISOString()}::timestamptz

        FROM eligible_patient AS p

        RETURNING user_id

      )

      SELECT
        p.name,
        p.email

      FROM eligible_patient AS p

      INNER JOIN created_token AS t
        ON t.user_id = p.id

    `);

    const patient = result.rows[0];

    // ========================================================
    // EVITAR ENUMERACIÓN DE USUARIOS
    // ========================================================

    if (!patient) {
      return acceptedResponse();
    }

    // ========================================================
    // ENVIAR CORREO MEDIANTE RESEND
    // ========================================================

    try {

      await sendEmail({

        to: String(patient.email),

        subject:
          locale === 'en'
            ? 'Lab-Work | Reset your password'
            : 'Lab-Work | Restablece tu contraseña',

        react: createElement(
          ResetPassword,
          {
            patientName: String(patient.name),

            resetUrl,

            expiresInMinutes:
              PASSWORD_RESET_EXPIRATION_MINUTES,

            locale,

            baseUrl:
              'https://labworkanalisisclinicos.com',
          },
        ),

      });

    } catch {

      console.error(
        'No fue posible enviar el correo de recuperación.',
      );
    }

    // ========================================================
    // RESPUESTA FINAL
    // ========================================================

    return acceptedResponse();

  } catch {

    console.error(
      'Error al procesar la recuperación de contraseña.',
    );

    return errorResponse(
      'RECOVERY_ERROR',
      'No fue posible procesar la solicitud.',
      500,
    );
  }
}
