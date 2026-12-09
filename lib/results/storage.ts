import { AwsClient } from 'aws4fetch';
import { z } from 'zod';

export class ResultStorageError extends Error {
  constructor(public readonly status: 502 | 503) {
    super(status === 503
      ? 'El almacenamiento de resultados no está configurado.'
      : 'El almacenamiento de resultados no respondió correctamente. Intenta de nuevo.');
  }
}

const storageConfig = z.object({
  accountId: z.string().regex(/^[a-f0-9]{32}$/i),
  bucket: z.string().regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/),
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
  if (!config.success) throw new ResultStorageError(503);

  const { accountId, bucket, accessKeyId, secretAccessKey } = config.data;
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: 's3', region: 'auto', retries: 0 });
  const endpoint = `https://${accountId}.r2.cloudflarestorage.com/${bucket}/lab-results`;

  return async (id: string, pdf?: ArrayBuffer) => {
    let response: Response;
    try {
      response = await client.fetch(`${endpoint}/${id}.pdf`, {
        method: pdf ? 'PUT' : 'GET',
        ...(pdf ? { body: pdf, headers: { 'Content-Type': 'application/pdf' } } : {}),
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new ResultStorageError(502);
    }

    if (!response.ok || (!pdf && !response.body)) {
      await response.body?.cancel();
      throw new ResultStorageError(502);
    }
    return response;
  };
}
