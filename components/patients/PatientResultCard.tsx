'use client';

import { useLocale, useTranslations } from 'next-intl';

import {
  FileText,
  CalendarDays,
  Download,
  Eye,
  CheckCircle2,
  Hash,
  Clock3,
} from 'lucide-react';

import type { PatientResult } from '@/lib/results/client/types';

import {
  getPatientResultFileUrl,
} from '@/lib/results/client/api';

interface Props {
  result: PatientResult;
}

/* ============================================================
   FORMATEAR FECHAS
============================================================ */

function formatDate(value: string | null, locale: string) {
  if (!value) return '—';

  const [year, month, day] = value
    .slice(0, 10)
    .split('-')
    .map(Number);

  if (!year || !month || !day) return value;

  return new Intl.DateTimeFormat(
    locale === 'en' ? 'en-US' : 'es-MX',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    },
  ).format(new Date(Date.UTC(year, month - 1, day)));
}
function formatPublishedDate(
  value: string | null,
  locale: string,
) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat(
    locale === 'en' ? 'en-US' : 'es-MX',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Mexico_City',
    },
  ).format(date);
}

/* ============================================================
   FORMATEAR TAMAÑO DEL DOCUMENTO
============================================================ */

function formatFileSize(bytes: number, locale: string) {
  const isMB = bytes >= 1024 * 1024;

  const size = isMB
    ? bytes / (1024 * 1024)
    : bytes / 1024;

  const formatted = new Intl.NumberFormat(
    locale === 'en' ? 'en-US' : 'es-MX',
    {
      maximumFractionDigits: isMB ? 2 : 1,
    },
  ).format(size);

  return `${formatted} ${isMB ? 'MiB' : 'KiB'}`;
}

/* ============================================================
   TARJETA DE RESULTADO CLÍNICO
============================================================ */

export default function PatientResultCard({
  result,
}: Props) {
  const t = useTranslations('PatientResults');
  const locale = useLocale();

  return (
    <article className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-[0_5px_20px_rgba(11,55,109,0.035)] sm:p-6">

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex min-w-0 flex-1 items-start gap-3">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eef4fb] text-[#0b376d]">
            <FileText size={24} />
          </div>

          <div className="min-w-0">

            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t('document')}
            </p>

            <h3 className="mt-1 break-words text-lg font-semibold leading-snug text-[#0b376d]">
              {result.title}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {formatFileSize(result.sizeBytes, locale)}
            </p>

          </div>

        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">

          <CheckCircle2 size={13} />

          {t('available')}

        </span>

      </div>

      {/* INFORMACIÓN DEL RESULTADO */}

      <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4">

        {/* FOLIO */}

        <div className="flex items-start gap-3">

          <Hash
            size={17}
            className="mt-0.5 shrink-0 text-[#5b9d30]"
          />

          <div className="min-w-0">

            <p className="text-xs text-slate-500">
              {t('folio')}
            </p>

            <p className="mt-0.5 break-all text-sm font-semibold text-[#0b376d]">
              {result.externalFolio}
            </p>

          </div>

        </div>

        {/* FECHA DEL RESULTADO */}

        <div className="flex items-start gap-3">

          <CalendarDays
            size={17}
            className="mt-0.5 shrink-0 text-[#5b9d30]"
          />

          <div>

            <p className="text-xs text-slate-500">
              {t('resultDate')}
            </p>

            <p className="mt-0.5 text-sm font-medium text-slate-700">
              {formatDate(result.resultDate, locale)}
            </p>

          </div>

        </div>

        {/* FECHA DE PUBLICACIÓN */}

        {result.publishedAt && (
          <div className="flex items-start gap-3">

            <Clock3
              size={17}
              className="mt-0.5 shrink-0 text-[#5b9d30]"
            />

            <div>

              <p className="text-xs text-slate-500">
                {t('publishedDate')}
              </p>

              <p className="mt-0.5 text-sm font-medium text-slate-700">
                {formatPublishedDate(result.publishedAt, locale)}
              </p>

            </div>

          </div>
        )}

      </div>

      {/* ACCIONES DEL DOCUMENTO */}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">

        {/* VISUALIZAR PDF */}

        <a
          href={getPatientResultFileUrl(result.id)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0b376d] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#124987]"
        >

          <Eye size={17} />

          {t('view')}

        </a>

        {/* DESCARGAR PDF */}

        <a
          href={getPatientResultFileUrl(result.id, true)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#0b376d] transition hover:border-[#bad6f2] hover:bg-[#eef4fb]"
        >

          <Download size={17} />

          {t('download')}

        </a>

      </div>

    </article>
  );
}