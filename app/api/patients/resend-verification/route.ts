
import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { createElement } from 'react';
import { getLocale } from 'next-intl/server';

import { getDb } from '@/lib/db';

import {
  users,
  emailVerificationTokens,
} from '@/lib/db/schema';

import {
  generateVerificationToken,
  buildVerificationUrl,
  VERIFICATION_EXPIRATION_HOURS,
} from '@/lib/auth/verification';

import {
  checkAuthIpRateLimit,
  checkAuthAccountRateLimit,
} from '@/lib/auth/rate-limit';

import { sendEmail } from '@/lib/email/resend';
import VerifyAccount from '@/emails/auth/VerifyAccount';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* ============================================================
   VALIDACIÓN
============================================================ */

const resendSchema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .email()
    .max(254),
}).strict();

/* ============================================================
   RESPUESTAS
============================================================ */

function response(
  body: Record<string, unknown>,
  status: number,
) {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
    },
  });
}

function acceptedResponse() {
  return response(
    {
      success: true,
      code: 'REQUEST_ACCEPTED',
      message:
        'Si tu cuenta está pendiente de verificación, recibirás un nuevo correo electrónico.',
    },
    200,
  );
}

function rateLimitedResponse() {
  return response(
    {
      success: false,
      code: 'RATE_LIMITED',
    },
    429,
  );
}

/* ============================================================
   REENVIAR CORREO
============================================================ */

export async function POST(request: Request) {
  try {

    /* VALIDAR ORIGEN */

    const origin = request.headers.get('origin');

    if (
      origin &&
      origin !== new URL(request.url).origin
    ) {
      return response(
        {
          success: false,
          code: 'FORBIDDEN',
        },
        403,
      );
    }

    /* CONTROL DE SOLICITUDES POR IP */

    const ipRateLimit = await checkAuthIpRateLimit(
      request,
      'resendVerification',
    );

    if (!ipRateLimit.allowed) {
      return rateLimitedResponse();
    }

    /* VALIDAR TIPO DE CONTENIDO */

    const contentType = request.headers
      .get('content-type')
      ?.split(';')[0]
      .trim()
      .toLowerCase();

    if (contentType !== 'application/json') {
      return response(
        {
          success: false,
          code: 'INVALID_CONTENT_TYPE',
        },
        415,
      );
    }

    /* VALIDAR SOLICITUD */

    const body = await request.json();

    const parsed = resendSchema.safeParse(body);

    if (!parsed.success) {
      return response(
        {
          success: false,
          code: 'INVALID_DATA',
        },
        400,
      );
    }

    const { email } = parsed.data;

    /* CONTROL DE SOLICITUDES POR CORREO */

    const accountRateLimit =
      await checkAuthAccountRateLimit(
        'resendVerification',
        email,
      );

    if (!accountRateLimit.allowed) {
      return rateLimitedResponse();
    }

    /* PREPARAR NUEVO TOKEN */

    const db = getDb();

    const locale =
      (await getLocale()) === 'en'
        ? 'en'
        : 'es';

    const {
      token,
      tokenHash,
      expiresAt,
    } = generateVerificationToken();

    const verificationUrl =
      buildVerificationUrl(token);

    /* ========================================================
       GENERAR TOKEN DE FORMA ATÓMICA

       Los tokens anteriores permanecen válidos hasta que
       expiren o se complete la activación de la cuenta.

       Esto evita que un error de envío deje al paciente
       sin un enlace de verificación funcional.
    ======================================================== */

    const result = await db.execute(sql`
      WITH pending_patient AS (
        UPDATE ${users} AS u

        SET updated_at = NOW()

        WHERE u.email = ${email}
          AND u.role = 'patient'
          AND u.is_active = false
          AND u.pending_email_verification = true
          AND u.email_verified_at IS NULL

        RETURNING
          u.id,
          u.name,
          u.email
      ),

      created_token AS (
        INSERT INTO ${emailVerificationTokens} (
          user_id,
          email,
          token_hash,
          expires_at
        )

        SELECT
          p.id,
          p.email,
          ${tokenHash},
          ${expiresAt.toISOString()}::timestamptz

        FROM pending_patient AS p

        RETURNING user_id
      )

      SELECT
        p.name,
        p.email

      FROM pending_patient AS p

      INNER JOIN created_token AS t
        ON t.user_id = p.id
    `);

    const patient = result.rows[0];

    /* RESPUESTA GENÉRICA */

    if (!patient) {
      return acceptedResponse();
    }

    /* ENVIAR CORREO */

    try {

      await sendEmail({
        to: String(patient.email),

        subject:
          locale === 'en'
            ? 'Lab-Work | Verify your email'
            : 'Lab-Work | Verifica tu correo electrónico',

        react: createElement(VerifyAccount, {
          patientName: String(patient.name),

          verificationUrl,

          expiresInHours:
            VERIFICATION_EXPIRATION_HOURS,

          locale,

          baseUrl:
            'https://labworkanalisisclinicos.com',
        }),
      });

    } catch {

      /*
       * No invalidamos los enlaces anteriores.
       * Tampoco exponemos información del paciente
       * ni detalles internos del proveedor.
       */

      console.error(
        'No fue posible reenviar el correo de verificación.',
      );

    }

    return acceptedResponse();

  } catch (error) {

    if (error instanceof SyntaxError) {
      return response(
        {
          success: false,
          code: 'INVALID_REQUEST',
        },
        400,
      );
    }

    console.error(
      'Error al solicitar correo de verificación.',
    );

    return response(
      {
        success: false,
        code: 'RESEND_ERROR',
      },
      500,
    );
  }
}
