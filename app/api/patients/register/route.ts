
import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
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

const registerSchema = z.object({
  name: z.string()
    .trim()
    .min(2)
    .max(160),

  email: z.string()
    .trim()
    .toLowerCase()
    .email()
    .max(254),

  password: z.string()
    .min(12)
    .max(72)
    .refine(
      (value) =>
        new TextEncoder().encode(value).length <= 72,
    ),

  birthDate: z.iso.date().refine(
    (value) =>
      value <= new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Mexico_City',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date()),
  ),
}).strict();

/* ============================================================
   RESPUESTAS
============================================================ */

function jsonResponse(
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

function rateLimitedResponse() {
  return jsonResponse(
    {
      error: 'Demasiadas solicitudes. Intenta más tarde.',
      code: 'RATE_LIMITED',
    },
    429,
  );
}

/* ============================================================
   REGISTRO DE PACIENTES
============================================================ */

export async function POST(request: Request) {
  try {

    /* VALIDAR ORIGEN */

    const origin = request.headers.get('origin');

    if (
      origin &&
      origin !== new URL(request.url).origin
    ) {
      return jsonResponse(
        {
          error: 'Solicitud no permitida.',
          code: 'FORBIDDEN',
        },
        403,
      );
    }

    /* CONTROL DE SOLICITUDES POR IP */

    const ipRateLimit = await checkAuthIpRateLimit(
      request,
      'register',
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
      return jsonResponse(
        {
          error: 'Formato de solicitud no permitido.',
          code: 'INVALID_CONTENT_TYPE',
        },
        415,
      );
    }

    /* VALIDAR FORMULARIO */

    const body = await request.json();

    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return jsonResponse(
        {
          error: 'Revisa los datos del formulario.',
          code: 'INVALID_DATA',
        },
        400,
      );
    }

    const {
      name,
      email,
      password,
      birthDate,
    } = parsed.data;

    /* CONTROL DE SOLICITUDES POR CORREO */

    const accountRateLimit =
      await checkAuthAccountRateLimit(
        'register',
        email,
      );

    if (!accountRateLimit.allowed) {
      return rateLimitedResponse();
    }

    /* PREPARAR REGISTRO */

    const db = getDb();

    const locale =
      (await getLocale()) === 'en'
        ? 'en'
        : 'es';

    const userId = randomUUID();

    const passwordHash = await hash(
      password,
      12,
    );

    const {
      token,
      tokenHash,
      expiresAt,
    } = generateVerificationToken();

    const verificationUrl =
      buildVerificationUrl(token);

    /* CREAR CUENTA Y TOKEN */

    await db.batch([
      db.insert(users).values({
        id: userId,
        name,
        email,
        passwordHash,
        birthDate,
        role: 'patient',
        isActive: false,
        emailVerifiedAt: null,
        pendingEmailVerification: true,
      }),

      db.insert(emailVerificationTokens).values({
        userId,
        email,
        tokenHash,
        expiresAt,
      }),
    ]);

    /* ENVIAR CORREO DE VERIFICACIÓN */

    let emailSent = false;

    try {

      await sendEmail({
        to: email,

        subject:
          locale === 'en'
            ? 'Lab-Work | Verify your email'
            : 'Lab-Work | Verifica tu correo electrónico',

        react: createElement(VerifyAccount, {
          patientName: name,
          verificationUrl,
          expiresInHours:
            VERIFICATION_EXPIRATION_HOURS,
          locale,
          baseUrl:
            'https://labworkanalisisclinicos.com',
        }),
      });

      emailSent = true;

    } catch {

      console.error(
        'No fue posible enviar el correo de verificación.',
      );

    }

    /* RESPUESTA */

    return jsonResponse(
      {
        message: emailSent
          ? 'Cuenta creada. Revisa tu correo electrónico.'
          : 'Cuenta creada, pero no fue posible enviar el correo de verificación.',

        emailSent,
        requiresVerification: true,
      },
      201,
    );

  } catch (error) {

    if (error instanceof SyntaxError) {
      return jsonResponse(
        {
          error: 'Solicitud inválida.',
          code: 'INVALID_REQUEST',
        },
        400,
      );
    }

    const databaseError = error as {
      code?: string;
      cause?: {
        code?: string;
      };
    };

    if (
      databaseError.code === '23505' ||
      databaseError.cause?.code === '23505'
    ) {
      return jsonResponse(
        {
          error: 'No fue posible registrar la cuenta.',
          code: 'REGISTRATION_FAILED',
        },
        409,
      );
    }

    console.error(
      'Error al registrar paciente.',
    );

    return jsonResponse(
      {
        error: 'No fue posible completar el registro.',
        code: 'REGISTRATION_ERROR',
      },
      500,
    );
  }
}
