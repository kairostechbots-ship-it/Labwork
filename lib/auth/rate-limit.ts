
import 'server-only';

import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { sql } from 'drizzle-orm';

import { getDb } from '@/lib/db';
import { authRateLimits } from '@/lib/db/schema';

/* ============================================================
   TIPOS
============================================================ */

interface RateLimitOptions {
  scope: string;
  identifier: string;
  maxAttempts: number;
  windowSeconds: number;
  cooldownSeconds?: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

type AuthRateLimitAction =
  | 'register'
  | 'resendVerification'
  | 'verifyEmail'
  | 'login'
  | 'resetPassword'
  | 'confirmPasswordReset';

interface RateLimitPolicy {
  scope: string;
  maxAttempts: number;
  windowSeconds: number;
  cooldownSeconds?: number;
}

/* ============================================================
   POLÍTICAS DE SEGURIDAD
============================================================ */

export const AUTH_RATE_LIMITS = {

  register: {
    account: {
      scope: 'patient-register',
      maxAttempts: 3,
      windowSeconds: 3600,
      cooldownSeconds: 60,
    },
    ip: {
      scope: 'patient-register-ip',
      maxAttempts: 10,
      windowSeconds: 3600,
    },
  },

  resendVerification: {
    account: {
      scope: 'patient-resend-verification',
      maxAttempts: 5,
      windowSeconds: 3600,
      cooldownSeconds: 60,
    },
    ip: {
      scope: 'patient-resend-verification-ip',
      maxAttempts: 20,
      windowSeconds: 3600,
    },
  },

  verifyEmail: {
    account: {
      scope: 'patient-verify-email',
      maxAttempts: 5,
      windowSeconds: 900,
    },
    ip: {
      scope: 'patient-verify-email-ip',
      maxAttempts: 30,
      windowSeconds: 900,
    },
  },

  login: {
    account: {
      scope: 'auth-login',
      maxAttempts: 10,
      windowSeconds: 900,
    },
    ip: {
      scope: 'auth-login-ip',
      maxAttempts: 50,
      windowSeconds: 900,
    },
  },

  resetPassword: {
    account: {
      scope: 'patient-reset-password',
      maxAttempts: 3,
      windowSeconds: 3600,
      cooldownSeconds: 60,
    },
    ip: {
      scope: 'patient-reset-password-ip',
      maxAttempts: 10,
      windowSeconds: 3600,
    },
  },
  confirmPasswordReset: {
  account: {
    scope: 'patient-confirm-password-reset',
    maxAttempts: 5,
    windowSeconds: 900,
  },
  ip: {
    scope: 'patient-confirm-password-reset-ip',
    maxAttempts: 20,
    windowSeconds: 900,
  },
},

} satisfies Record<
  AuthRateLimitAction,
  {
    account: RateLimitPolicy;
    ip: RateLimitPolicy;
  }
>;

/* ============================================================
   IDENTIFICAR IP DEL CLIENTE
============================================================ */

export function getClientIp(
  request: Request,
): string | null {

  /*
   * Solo confiar en este encabezado cuando la aplicación
   * esté desplegada detrás de Cloudflare y no exista
   * acceso directo al origen.
   */

  if (process.env.TRUST_CLOUDFLARE_PROXY !== 'true') {
    return null;
  }

  const ip = request.headers
    .get('cf-connecting-ip')
    ?.trim();

  if (!ip || isIP(ip) === 0) {
    return null;
  }

  return ip.toLowerCase();
}

/* ============================================================
   GENERAR IDENTIFICADOR
============================================================ */

export function buildRateLimitKey(
  scope: string,
  identifier: string,
): string {

  const hash = createHash('sha256')
    .update(identifier.trim().toLowerCase())
    .digest('hex');

  return `${scope}:${hash}`;
}

/* ============================================================
   CONTROL PERSISTENTE DE SOLICITUDES
============================================================ */

export async function checkRateLimit({
  scope,
  identifier,
  maxAttempts,
  windowSeconds,
  cooldownSeconds = 0,
}: RateLimitOptions): Promise<RateLimitResult> {

  if (
    !/^[a-z0-9-]{1,80}$/.test(scope) ||
    !identifier.trim() ||
    !Number.isSafeInteger(maxAttempts) ||
    maxAttempts < 1 ||
    !Number.isSafeInteger(windowSeconds) ||
    windowSeconds < 1 ||
    !Number.isSafeInteger(cooldownSeconds) ||
    cooldownSeconds < 0 ||
    cooldownSeconds > windowSeconds
  ) {
    throw new Error(
      'Configuración de rate limit inválida.',
    );
  }

  const key = buildRateLimitKey(
    scope,
    identifier,
  );

  const db = getDb();

  const result = await db.execute(sql`
    INSERT INTO ${authRateLimits} AS rl (
      key,
      attempts,
      window_started_at,
      last_attempt_at,
      expires_at
    )

    VALUES (
      ${key},
      1,
      NOW(),
      NOW(),
      NOW() + (
        ${windowSeconds} * INTERVAL '1 second'
      )
    )

    ON CONFLICT (key)
    DO UPDATE SET

      attempts = CASE
        WHEN rl.expires_at <= NOW()
          THEN 1
        ELSE rl.attempts + 1
      END,

      window_started_at = CASE
        WHEN rl.expires_at <= NOW()
          THEN NOW()
        ELSE rl.window_started_at
      END,

      last_attempt_at = NOW(),

      expires_at = CASE
        WHEN rl.expires_at <= NOW()
          THEN NOW() + (
            ${windowSeconds} * INTERVAL '1 second'
          )
        ELSE rl.expires_at
      END

    WHERE
      (
        rl.expires_at <= NOW()
        OR rl.attempts < ${maxAttempts}
      )

      AND rl.last_attempt_at <= NOW() - (
        ${cooldownSeconds} * INTERVAL '1 second'
      )

    RETURNING attempts
  `);

  const row = result.rows[0];

  if (!row) {
    return {
      allowed: false,
      remaining: 0,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(
      0,
      maxAttempts - Number(row.attempts),
    ),
  };
}

/* ============================================================
   CONTROL POR IP
============================================================ */

export async function checkAuthIpRateLimit(
  request: Request,
  action: AuthRateLimitAction,
): Promise<RateLimitResult> {

  const ip = getClientIp(request);

  if (!ip) {

    /*
     * Si esperamos recibir tráfico de Cloudflare,
     * no permitir solicitudes sin una IP válida.
     */

    if (
      process.env.TRUST_CLOUDFLARE_PROXY === 'true'
    ) {
      return {
        allowed: false,
        remaining: 0,
      };
    }

    /*
     * Desarrollo local o entorno sin proxy confiable:
     * utilizar un límite global compartido.
     */

    return checkRateLimit({
      scope: `${AUTH_RATE_LIMITS[action].ip.scope}-fallback`,
      identifier: 'global',
      maxAttempts:
        AUTH_RATE_LIMITS[action].ip.maxAttempts,
      windowSeconds:
        AUTH_RATE_LIMITS[action].ip.windowSeconds,
    });
  }

  return checkRateLimit({
    ...AUTH_RATE_LIMITS[action].ip,
    identifier: ip,
  });
}

/* ============================================================
   CONTROL POR CUENTA
============================================================ */

export async function checkAuthAccountRateLimit(
  action: AuthRateLimitAction,
  identifier: string,
): Promise<RateLimitResult> {

  return checkRateLimit({
    ...AUTH_RATE_LIMITS[action].account,
    identifier,
  });
}

/* ============================================================
   LIMPIEZA DE REGISTROS EXPIRADOS
============================================================ */

export async function cleanupExpiredRateLimits() {

  const db = getDb();

  await db.execute(sql`
    DELETE FROM ${authRateLimits}
    WHERE expires_at <= NOW() - INTERVAL '24 hours'
  `);
}
