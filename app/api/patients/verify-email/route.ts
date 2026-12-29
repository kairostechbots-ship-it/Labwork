
import { NextResponse } from 'next/server';
import { sql, eq, and, isNull, gt } from 'drizzle-orm';
import { compare } from 'bcryptjs';
import { z } from 'zod';

import { getDb } from '@/lib/db';

import {
  users,
  emailVerificationTokens,
} from '@/lib/db/schema';

import {
  hashVerificationToken,
} from '@/lib/auth/verification';

import { checkRateLimit } from '@/lib/auth/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* ============================================================
   VALIDACIÓN
============================================================ */

const verificationSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),

  password: z.string()
    .min(12)
    .max(72)
    .refine(
      (value) =>
        new TextEncoder().encode(value).length <= 72,
    ),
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

/* ============================================================
   VERIFICACIÓN DE CORREO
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

    /* VALIDAR SOLICITUD */

    const body = await request.json();

    const parsed =
      verificationSchema.safeParse(body);

    if (!parsed.success) {
      return response(
        {
          success: false,
          code: 'INVALID_DATA',
        },
        400,
      );
    }

    const { token, password } = parsed.data;

    const tokenHash =
      hashVerificationToken(token);

    const db = getDb();

    /* BUSCAR TOKEN Y PACIENTE */

    const [patient] = await db
      .select({
        id: users.id,
        email: users.email,
        passwordHash: users.passwordHash,
      })
      .from(emailVerificationTokens)
      .innerJoin(
        users,
        eq(
          emailVerificationTokens.userId,
          users.id,
        ),
      )
      .where(
        and(
          eq(
            emailVerificationTokens.tokenHash,
            tokenHash,
          ),
          eq(
            emailVerificationTokens.email,
            users.email,
          ),
          isNull(emailVerificationTokens.usedAt),
          gt(
            emailVerificationTokens.expiresAt,
            sql`NOW()`,
          ),
          eq(users.role, 'patient'),
          eq(users.isActive, false),
          eq(users.pendingEmailVerification, true),
          isNull(users.emailVerifiedAt),
        ),
      )
      .limit(1);

    if (!patient) {
      return response(
        {
          success: false,
          code: 'INVALID_OR_EXPIRED_TOKEN',
        },
        400,
      );
    }

    /* CONTROL DE INTENTOS */

    const rateLimit = await checkRateLimit({
      scope: 'patient-verify-email',
      identifier: patient.id,
      maxAttempts: 5,
      windowSeconds: 900,
    });

    if (!rateLimit.allowed) {
      return response(
        {
          success: false,
          code: 'RATE_LIMITED',
        },
        429,
      );
    }

    /* CONFIRMAR CONTRASEÑA */

    const passwordMatches = await compare(
      password,
      patient.passwordHash,
    );

    if (!passwordMatches) {
      return response(
        {
          success: false,
          code: 'INVALID_PASSWORD',
        },
        400,
      );
    }

    /* ACTIVACIÓN ATÓMICA */

    const result = await db.execute(sql`
      WITH activated_user AS (
        UPDATE ${users} AS u

        SET
          is_active = true,
          pending_email_verification = false,
          email_verified_at = NOW(),
          updated_at = NOW()

        WHERE
          u.id = ${patient.id}
          AND u.role = 'patient'
          AND u.is_active = false
          AND u.pending_email_verification = true
          AND u.email_verified_at IS NULL
          AND u.password_hash = ${patient.passwordHash}

          AND EXISTS (
            SELECT 1
            FROM ${emailVerificationTokens} AS t

            WHERE t.user_id = u.id
              AND t.email = u.email
              AND t.token_hash = ${tokenHash}
              AND t.used_at IS NULL
              AND t.expires_at > NOW()
          )

        RETURNING u.id
      )

      UPDATE ${emailVerificationTokens} AS t

      SET used_at = NOW()

      FROM activated_user AS a

      WHERE t.user_id = a.id
        AND t.used_at IS NULL

      RETURNING t.id
    `);

    if (result.rows.length === 0) {
      return response(
        {
          success: false,
          code: 'INVALID_OR_EXPIRED_TOKEN',
        },
        400,
      );
    }

    /* VERIFICACIÓN EXITOSA */

    return response(
      {
        success: true,
        code: 'EMAIL_VERIFIED',
      },
      200,
    );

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
      'Error al verificar el correo electrónico.',
    );

    return response(
      {
        success: false,
        code: 'VERIFICATION_ERROR',
      },
      500,
    );
  }
}
