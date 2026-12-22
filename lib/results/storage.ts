import 'server-only';

import { AwsClient } from 'aws4fetch';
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

const storageConfig = z.object({
  accountId: z.string().regex(/^[a-f0-9]{32}$/i),

  bucket: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/),

  accessKeyId: z.string().min(1),

  secretAccessKey: z.string().min(1),
});

export function resultStorage() {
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
    `https://${accountId}.r2.cloudflarestorage.com/${bucket}/lab-results`;

  return async (id: string, pdf?: ArrayBuffer) => {
    const validId = z.uuid().safeParse(id);

    if (!validId.success) {
      throw new ResultStorageError(502);
    }

    const objectId = validId.data.toLowerCase();

    let response: Response;

    try {
      response = await client.fetch(
        `${endpoint}/${objectId}.pdf`,
        {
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
        },
      );
    } catch {
      console.error('[R2] Error de conexión.');

      throw new ResultStorageError(502);
    }

    if (!response.ok || (!pdf && !response.body)) {
      console.error('[R2] Error de almacenamiento.', {
        status: response.status,
        requestId: response.headers.get('x-amz-request-id'),
      });

      await response.body?.cancel().catch(() => undefined);

      throw new ResultStorageError(502);
    }

    return response;
  };
}