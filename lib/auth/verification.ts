
import 'server-only';

import { randomBytes, createHash } from 'node:crypto';

export const VERIFICATION_EXPIRATION_HOURS = 24;

export function hashVerificationToken(token: string): string {
  return createHash('sha256')
    .update(token)
    .digest('hex');
}

export function generateVerificationToken() {
  const token = randomBytes(32).toString('hex');

  const tokenHash = hashVerificationToken(token);

  const expiresAt = new Date(
    Date.now() +
      VERIFICATION_EXPIRATION_HOURS * 60 * 60 * 1000,
  );

  return {
    token,
    tokenHash,
    expiresAt,
  };
}

export function buildVerificationUrl(token: string): string {
  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error('APP_URL no está configurada.');
  }

  const url = new URL('/verificar-correo', appUrl);

  if (
    url.protocol !== 'https:' &&
    !(
      url.protocol === 'http:' &&
      url.hostname === 'localhost' &&
      process.env.NODE_ENV !== 'production'
    )
  ) {
    throw new Error('APP_URL no es segura.');
  }

  url.searchParams.set('token', token);

  return url.toString();
}
