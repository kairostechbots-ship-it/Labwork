'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import {
  FileText,
  RefreshCw,
  Loader2,
  AlertCircle,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import {
  getPatientResults,
} from '@/lib/results/client/api';

import type {
  PatientResult,
  ResultPagination,
} from '@/lib/results/client/types';

import PatientResultCard from './PatientResultCard';

/* ============================================================
   CONFIGURACIÓN
============================================================ */

const PAGE_SIZE = 25;

const INITIAL_PAGINATION: ResultPagination = {
  limit: PAGE_SIZE,
  offset: 0,
  hasMore: false,
};

/* ============================================================
   RESULTADOS DEL PACIENTE
============================================================ */

export default function PatientResults() {
  const t = useTranslations('PatientResults');

  const [results, setResults] = useState<PatientResult[]>([]);

  const [pagination, setPagination] =
    useState<ResultPagination>(INITIAL_PAGINATION);

  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  /* ============================================================
     CONSULTAR RESULTADOS
  ============================================================ */

  useEffect(() => {
    const controller = new AbortController();

    async function loadResults() {
      setLoading(true);
      setError(false);
      setResults([]);

      try {
        const response = await getPatientResults(
          PAGE_SIZE,
          offset,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        if (
          !Array.isArray(response.data) ||
          !response.pagination
        ) {
          throw new Error('Invalid results response');
        }

        // Si se revocaron resultados y la página actual
        // quedó vacía, regresar a la página anterior.
        if (response.data.length === 0 && offset > 0) {
          setOffset(Math.max(0, offset - PAGE_SIZE));
          return;
        }

        setResults(response.data);
        setPagination(response.pagination);

      } catch {
        if (controller.signal.aborted) return;

        setResults([]);
        setPagination(INITIAL_PAGINATION);
        setError(true);

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadResults();

    return () => controller.abort();

  }, [offset, refreshKey]);

  /* ============================================================
     ACTUALIZAR RESULTADOS
  ============================================================ */

  function handleRefresh() {
    if (loading) return;

    setLoading(true);
    setOffset(0);
    setRefreshKey((previous) => previous + 1);
  }

  /* ============================================================
     PAGINACIÓN
  ============================================================ */

  function handlePreviousPage() {
    if (loading || offset === 0) return;

    setLoading(true);
    setOffset((previous) =>
      Math.max(0, previous - PAGE_SIZE),
    );
  }

  function handleNextPage() {
    if (loading || !pagination.hasMore) return;

    setLoading(true);
    setOffset((previous) => previous + PAGE_SIZE);
  }

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  const showPagination =
    !loading &&
    !error &&
    results.length > 0 &&
    (offset > 0 || pagination.hasMore);

  return (
    <section className="space-y-6">

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h2 className="text-xl font-semibold text-[#0b376d]">
            {t('title')}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {t('description')}
          </p>

        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          aria-label={t('refresh')}
          title={t('refresh')}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0b376d] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >

          <RefreshCw
            size={17}
            className={loading ? 'animate-spin' : ''}
          />

        </button>

      </div>

      {/* ESTADO DE CARGA */}

      {loading && (
        <div
          role="status"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-14"
        >

          <Loader2
            size={30}
            className="animate-spin text-[#0b376d]"
          />

          <p className="text-sm text-slate-500">
            {t('loading')}
          </p>

        </div>
      )}

      {/* ERROR DE CONSULTA */}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6"
        >

          <div className="flex items-start gap-3">

            <AlertCircle
              size={23}
              className="mt-0.5 shrink-0 text-red-600"
            />

            <div>

              <h3 className="font-semibold text-red-800">
                {t('errorTitle')}
              </h3>

              <p className="mt-1 text-sm text-red-700">
                {t('errorDescription')}
              </p>

              <button
                type="button"
                onClick={handleRefresh}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
              >

                <RefreshCw size={16} />

                {t('retry')}

              </button>

            </div>

          </div>

        </div>
      )}

      {/* SIN RESULTADOS */}

      {!loading && !error && results.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eef4fb]">

            <FileText
              size={30}
              className="text-[#0b376d]"
            />

          </div>

          <h3 className="mt-5 text-lg font-semibold text-[#0b376d]">
            {t('emptyTitle')}
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {t('emptyDescription')}
          </p>

        </div>
      )}

      {/* LISTADO DE RESULTADOS */}

      {!loading && !error && results.length > 0 && (
        <>

          <p className="text-sm text-slate-500">

        {offset === 0 &&
results.length === 1 &&
!pagination.hasMore
  ? t('showingSingle')
  : t('showing', {
      from: offset + 1,
      to: offset + results.length,
    })}

          </p>

          <div className="grid items-start gap-4 lg:grid-cols-2">

            {results.map((result) => (
              <PatientResultCard
                key={result.id}
                result={result}
              />
            ))}

          </div>

        </>
      )}

      {/* PAGINACIÓN */}

      {showPagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">

          <p className="text-sm font-medium text-slate-500">

            {t('page', {
              page: currentPage,
            })}

          </p>

          <div className="flex items-center gap-2">

            <button
              type="button"
              disabled={loading || offset === 0}
              onClick={handlePreviousPage}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-[#0b376d] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >

              <ChevronLeft size={17} />

              {t('previous')}

            </button>

            <button
              type="button"
              disabled={loading || !pagination.hasMore}
              onClick={handleNextPage}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-[#0b376d] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >

              {t('next')}

              <ChevronRight size={17} />

            </button>

          </div>

        </div>
      )}

      {/* AVISO DE PRIVACIDAD */}

      <div className="flex items-start gap-3 rounded-2xl border border-[#dcebd3] bg-[#f3f8ef] p-4 sm:p-5">

        <ShieldCheck
          size={23}
          className="mt-0.5 shrink-0 text-[#5b9d30]"
        />

        <p className="text-sm leading-6 text-slate-600">
          {t('privacyNotice')}
        </p>

      </div>

    </section>
  );
}