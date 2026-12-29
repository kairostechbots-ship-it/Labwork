import 'server-only';

import { AwsClient } from 'aws4fetch';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { z } from 'zod';

export class ResultStorageError extends Error {
  constructor(public readonly status: 502 | 503) {
    super(
      status === 503
        ? 'El almacenamiento de resultados no está configurado.'
        : 'El almacenamiento de resultados no respondió correctamente. Intenta de nuevo.',
    );

    this.name = 'ResultStorageError';
  }
}

// ==========================================
// CONFIGURACIÓN S3
// ==========================================

const storageConfig = z.object({
  accountId: z.string().regex(/^[a-f0-9]{32}$/i),

  bucket: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/),

  accessKeyId: z.string().min(1),

  secretAccessKey: z.string().min(1),
});

// ==========================================
// TIPOS DEL BINDING R2
// ==========================================

interface NativeR2Bucket {
  put(
    key: string,
    value: ArrayBuffer,
    options?: {
      httpMetadata?: {
        contentType?: string;
      };
    },
  ): Promise<unknown>;

  get(key: string): Promise<{
    body: ReadableStream<Uint8Array>;
    size: number;
  } | null>;
}

// ==========================================
// OBTENER BINDING DE CLOUDFLARE
// ==========================================

function getNativeBucket(): NativeR2Bucket | undefined {
  try {
    const { env } = getCloudflareContext();

    return (
      env as unknown as {
        RESULTS_BUCKET?: NativeR2Bucket;
      }
    ).RESULTS_BUCKET;
  } catch {
    // El contexto no está disponible en Next.js
    // local o en Vercel.
    return undefined;
  }
}

// ==========================================
// ALMACENAMIENTO DE RESULTADOS
// ==========================================

export function resultStorage() {
  return async (id: string, pdf?: ArrayBuffer) => {
    const validId = z.uuid().safeParse(id);

    if (!validId.success) {
      throw new ResultStorageError(502);
    }

    const objectId = validId.data.toLowerCase();
    const objectKey = `lab-results/${objectId}.pdf`;

    const nativeBucket = getNativeBucket();

    // ======================================
    // CLOUDFLARE: BINDING NATIVO R2
    // ======================================

    if (nativeBucket) {
      try {
        if (pdf) {
          await nativeBucket.put(objectKey, pdf, {
            httpMetadata: {
              contentType: 'application/pdf',
            },
          });

          console.info('[R2] Carga mediante binding nativo.');

          return new Response(null, {
            status: 200,
          });
        }

        const object = await nativeBucket.get(objectKey);

        if (!object) {
          console.error('[R2] Documento no encontrado.');

          throw new ResultStorageError(502);
        }

        return new Response(object.body, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Length': String(object.size),
            'Cache-Control': 'private, no-store',
          },
        });
      } catch (error) {
        if (error instanceof ResultStorageError) {
          throw error;
        }

        console.error('[R2] Error del binding nativo.', {
          name:
            error instanceof Error
              ? error.name
              : 'UnknownError',
        });

        throw new ResultStorageError(502);
      }
    }

    // ======================================
    // LOCAL Y VERCEL: API COMPATIBLE CON S3
    // ======================================

    const config = storageConfig.safeParse({
      accountId: process.env.R2_ACCOUNT_ID,
      bucket: process.env.R2_RESULTS_BUCKET,
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    });

    if (!config.success) {
      throw new ResultStorageError(503);
    }

    const {
      accountId,
      bucket,
      accessKeyId,
      secretAccessKey,
    } = config.data;

    const client = new AwsClient({
      accessKeyId,
      secretAccessKey,
      service: 's3',
      region: 'auto',
      retries: 0,
    });

    const endpoint =
      `https://${accountId}.r2.cloudflarestorage.com/${bucket}/${objectKey}`;

    let response: Response;

    try {
      response = await client.fetch(endpoint, {
        method: pdf ? 'PUT' : 'GET',

        ...(pdf
          ? {
              body: pdf,
              headers: {
                'Content-Type': 'application/pdf',
                'Content-Length': String(pdf.byteLength),
              },
            }
          : {}),

        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      console.error('[R2] Error de conexión S3.', {
        name:
          error instanceof Error
            ? error.name
            : 'UnknownError',
      });

      throw new ResultStorageError(502);
    }

    if (!response.ok || (!pdf && !response.body)) {
      const errorBody = !response.ok
        ? await response.text().catch(() => '')
        : '';

      const errorCode = errorBody.match(
        /<Code>([^<]+)<\/Code>/,
      )?.[1];

      console.error('[R2] Error de almacenamiento S3.', {
        status: response.status,
        statusText: response.statusText,
        requestId: response.headers.get('x-amz-request-id'),
        contentType: response.headers.get('content-type'),
        cfRay: response.headers.get('cf-ray'),
        errorCode: errorCode ?? 'Sin código S3',
      });

      await response.body?.cancel().catch(() => undefined);

      throw new ResultStorageError(502);
    }

    return response;
  };
}