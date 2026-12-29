import 'server-only';

import {
  checkRateLimit,
  getClientIp,
} from '@/lib/auth/rate-limit';

import { isContactEmail } from './validators';

// ============================================================
// POLÍTICAS DEL FORMULARIO DE CONTACTO
// ============================================================

const CONTACT_RATE_LIMITS = {
  ip: {
    scope: 'contact-form-ip',
    maxAttempts: 5,
    windowSeconds: 3600,
  },

  contact: {
    scope: 'contact-form-identifier',
    maxAttempts: 3,
    windowSeconds: 3600,
    cooldownSeconds: 60,
  },

  global: {
    scope: 'contact-form-global',
    maxAttempts: 50,
    windowSeconds: 3600,
  },
} as const;

// ============================================================
// NORMALIZAR MEDIO DE CONTACTO
// ============================================================

function normalizeContact(contact: string): string {
  const value = contact.trim();

  if (isContactEmail(value)) {
    return value.toLowerCase();
  }

  return value.replace(/\D/g, '');
}

// ============================================================
// VERIFICAR LÍMITES DE SOLICITUDES
// ============================================================

export async function checkContactRateLimit(
  request: Request,
  contact: string,
): Promise<boolean> {

  const ip = getClientIp(request);

  // Si Cloudflare es nuestro proxy confiable,
  // exigimos una dirección IP válida.

  if (
    process.env.TRUST_CLOUDFLARE_PROXY === 'true' &&
    !ip
  ) {
    return false;
  }

  // 1. Limitar solicitudes por dirección IP.

  if (ip) {
    const ipResult = await checkRateLimit({
      ...CONTACT_RATE_LIMITS.ip,
      identifier: ip,
    });

    if (!ipResult.allowed) {
      return false;
    }
  }

  // 2. Limitar solicitudes por correo o teléfono.

  const contactResult = await checkRateLimit({
    ...CONTACT_RATE_LIMITS.contact,
    identifier: normalizeContact(contact),
  });

  if (!contactResult.allowed) {
    return false;
  }

  // 3. Proteger la cuota general de correos.

  const globalResult = await checkRateLimit({
    ...CONTACT_RATE_LIMITS.global,
    identifier: 'global',
  });

  return globalResult.allowed;
}