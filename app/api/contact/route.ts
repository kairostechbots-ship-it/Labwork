import { NextResponse } from 'next/server';

import { contactSchema } from '@/lib/contact/validators';
import { checkContactRateLimit } from '@/lib/contact/rate-limit';
import { sendContactEmails } from '@/lib/email/contact';

export const runtime = 'nodejs';

// ============================================================
// CONFIGURACIÓN
// ============================================================

const MAX_BODY_SIZE = 32 * 1024;

// ============================================================
// RESPUESTAS
// ============================================================

function errorResponse(
  code: string,
  status: number,
) {
  return NextResponse.json(
    {
      success: false,
      code,
    },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}

function successResponse() {
  return NextResponse.json(
    {
      success: true,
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
// POST /api/contact
// ============================================================

export async function POST(request: Request) {
  try {
    // 1. Verificar el tipo de contenido.

    const contentType =
      request.headers.get('content-type') || '';

    if (
      contentType.split(';')[0].trim().toLowerCase()
      !== 'application/json'
    ) {
      return errorResponse(
        'INVALID_CONTENT_TYPE',
        415,
      );
    }

    // 2. Limitar el tamaño de la solicitud.

    const contentLength = Number(
      request.headers.get('content-length') || '0',
    );

    if (contentLength > MAX_BODY_SIZE) {
      return errorResponse(
        'PAYLOAD_TOO_LARGE',
        413,
      );
    }

    if (!request.body) {
      return errorResponse('INVALID_JSON', 400);
    }

    const reader = request.body.getReader();
    const decoder = new TextDecoder();

    let body = '';
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        totalBytes += value.byteLength;

        if (totalBytes > MAX_BODY_SIZE) {
          await reader.cancel();

          return errorResponse(
            'PAYLOAD_TOO_LARGE',
            413,
          );
        }

        body += decoder.decode(value, {
          stream: true,
        });
      }

      body += decoder.decode();
    } finally {
      reader.releaseLock();
    }

    // 3. Interpretar el JSON.

    let payload: unknown;

    try {
      payload = JSON.parse(body);
    } catch {
      return errorResponse('INVALID_JSON', 400);
    }

    // 4. Validar los datos con Zod.

    const validation = contactSchema.safeParse(payload);

    if (!validation.success) {
      return errorResponse(
        'VALIDATION_ERROR',
        400,
      );
    }

    const data = validation.data;

    // 5. Detectar bots mediante honeypot.

    if (data.website.trim()) {
      return successResponse();
    }

    // 6. Aplicar límites de solicitudes.

    const allowed = await checkContactRateLimit(
      request,
      data.contact,
    );

    if (!allowed) {
      return errorResponse(
        'RATE_LIMIT_EXCEEDED',
        429,
      );
    }

    // 7. Enviar correo al laboratorio.
    // La confirmación al visitante permanece
    // desactivada hasta incorporar Turnstile.

    await sendContactEmails(data, {
      sendConfirmation: false,
    });

    // 8. Confirmar recepción.

    return successResponse();

  } catch {
    console.error(
      '[CONTACT] No fue posible procesar la solicitud.',
    );

    return errorResponse(
      'CONTACT_SEND_FAILED',
      500,
    );
  }
}