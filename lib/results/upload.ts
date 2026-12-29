import 'server-only';

import { ResultApiError } from './api';

const maxPdfBytes = 4 * 1024 * 1024;

const maxRequestBytes = maxPdfBytes + 64 * 1024;

export async function readResultForm(request: Request) {
  const contentType = request.headers.get('Content-Type');

  if (
    !contentType
      ?.toLowerCase()
      .startsWith('multipart/form-data;')
  ) {
    throw new ResultApiError(
      'Usa multipart/form-data para enviar el PDF.',
      415,
    );
  }

  const sizeError = new ResultApiError(
    'El PDF debe pesar como máximo 4 MiB.',
    413,
  );

  const contentLength = Number(
    request.headers.get('Content-Length'),
  );

  if (contentLength > maxRequestBytes) {
    await request.body?.cancel().catch(() => undefined);
    throw sizeError;
  }

  if (!request.body) {
    throw new ResultApiError(
      'Falta el cuerpo del formulario.',
      400,
    );
  }

  const reader = request.body.getReader();

  const chunks: Uint8Array[] = [];

  let bytesRead = 0;

  try {
    for (
      let chunk = await reader.read();
      !chunk.done;
      chunk = await reader.read()
    ) {
      bytesRead += chunk.value.byteLength;

      if (bytesRead > maxRequestBytes) {
        await reader.cancel().catch(() => undefined);

        throw sizeError;
      }

      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(bytesRead);

  let offset = 0;

  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let form: FormData;

  try {
    form = await new Response(body, {
      headers: {
        'Content-Type': contentType,
      },
    }).formData();
  } catch {
    throw new ResultApiError(
      'El formulario multipart no es válido.',
      400,
    );
  }

  // Evitar campos duplicados y archivos adicionales.
  const seenFields = new Set<string>();

  for (const [key, value] of form.entries()) {
    if (seenFields.has(key)) {
      throw new ResultApiError(
        'El formulario contiene campos duplicados.',
        422,
      );
    }

    seenFields.add(key);

    if (typeof value !== 'string' && key !== 'file') {
      throw new ResultApiError(
        'El formulario contiene archivos no permitidos.',
        422,
      );
    }
  }

  const pdf = form.get('file');

  if (!pdf || typeof pdf === 'string') {
    throw new ResultApiError(
      'Adjunta un archivo en el campo file.',
      422,
    );
  }

  if (pdf.size === 0) {
    throw new ResultApiError(
      'El archivo PDF está vacío.',
      422,
    );
  }

  if (pdf.size > maxPdfBytes) {
    throw sizeError;
  }

  const decoder = new TextDecoder();

  const buffer = await pdf.arrayBuffer();

  const header = decoder.decode(
    buffer.slice(0, 8),
  );

  const end = decoder
    .decode(buffer.slice(-1024))
    .trimEnd();

  if (
    !/^%PDF-\d\.\d$/.test(header) ||
    !end.endsWith('%%EOF')
  ) {
    throw new ResultApiError(
      'El archivo debe ser un PDF válido.',
      415,
    );
  }

  return {
    form,
    buffer,
  };
}

export async function resultUploadFingerprint(
  fields: object,
  buffer: ArrayBuffer,
) {
  const contentDigest = await crypto.subtle.digest(
    'SHA-256',
    buffer,
  );

  const input = JSON.stringify([
    fields,
    digestHex(contentDigest),
  ]);

  return digestHex(
    await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(input),
    ),
  );
}

function digestHex(digest: ArrayBuffer) {
  return Array.from(
    new Uint8Array(digest),
    (byte) => byte.toString(16).padStart(2, '0'),
  ).join('');
}