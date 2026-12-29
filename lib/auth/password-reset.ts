
import 'server-only';

import {
  randomBytes,
  createHash,
} from 'node:crypto';

/* ============================================================
   CONFIGURACIÓN
============================================================ */

export const PASSWORD_RESET_EXPIRATION_MINUTES = 30;

/* ============================================================
   GENERAR HASH DEL TOKEN
============================================================ */

export function hashPasswordResetToken(
  token: string,
): string {
  return createHash('sha256')
    .update(token)
    .digest('hex');
}

/* ============================================================
   GENERAR TOKEN DE RECUPERACIÓN
============================================================ */

export function generatePasswordResetToken() {

  const token = randomBytes(32)
    .toString('hex');

  const tokenHash =
    hashPasswordResetToken(token);

  const expiresAt = new Date(
    Date.now() +
      PASSWORD_RESET_EXPIRATION_MINUTES *
        60 *
        1000,
  );

  return {
    token,
    tokenHash,
    expiresAt,
  };
}

/* ============================================================
   CONSTRUIR ENLACE DE RECUPERACIÓN
============================================================ */

export function buildPasswordResetUrl(
  token: string,
): string {

  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error(
      'APP_URL no está configurada.',
    );
  }

  const url = new URL(
    '/restablecer-contrasena',
    appUrl,
  );

  const isLocalDevelopment =
    url.protocol === 'http:' &&
    url.hostname === 'localhost' &&
    process.env.NODE_ENV !== 'production';

  if (
    url.protocol !== 'https:' &&
    !isLocalDevelopment
  ) {
    throw new Error(
      'APP_URL no es segura.',
    );
  }

  url.searchParams.set('token', token);

  return url.toString();
}
