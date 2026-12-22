'use client';

import { useEffect, useState } from 'react';

import {
  X,
  UserRound,
  Mail,
  CalendarDays,
  FileText,
  FileUp,
  Eye,
  Download,
  Loader2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Building2,
} from 'lucide-react';

import type {
  AdminPatient,
} from '@/lib/patients/client/types';

import type {
  AdminResult,
  ResultBranch,
  ResultPagination,
} from '@/lib/results/client/types';

import {
  getAdminResults,
  getAdminResultFileUrl,
} from '@/lib/results/client/api';

import ResultStatusBadge from '../results/ResultStatusBadge';

interface Props {
  patient: AdminPatient;
  branches: ResultBranch[];
  onClose: () => void;
  onUploadResult: (patient: AdminPatient) => void;
  onViewResult: (resultId: string) => void;
}

const PAGE_SIZE = 25;

const INITIAL_PAGINATION: ResultPagination = {
  limit: PAGE_SIZE,
  offset: 0,
  hasMore: false,
};

/* ============================================================
   FORMATEADORES
============================================================ */

function formatDate(value: string | null): string {
  if (!value) return 'No registrada';

  const date = new Date(
    `${value.slice(0, 10)}T00:00:00Z`,
  );

  if (Number.isNaN(date.getTime())) {
    return 'No registrada';
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function formatDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'No disponible';
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  }).format(date);
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  }

  return `${(bytes / 1024).toFixed(1)} KiB`;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'P';
}

/* ============================================================
   DETALLE DEL PACIENTE
============================================================ */

export default function PatientDetailDialog({
  patient,
  branches,
  onClose,
  onUploadResult,
  onViewResult,
}: Props) {

  const [results, setResults] =
    useState<AdminResult[]>([]);

  const [pagination, setPagination] =
    useState<ResultPagination>(INITIAL_PAGINATION);

  const [offset, setOffset] = useState(0);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);

  /* ============================================================
     CONSULTAR HISTORIAL
  ============================================================ */

  useEffect(() => {

    const controller = new AbortController();

    async function loadResults() {

      setLoading(true);
      setError('');
      setResults([]);

      try {

        const response = await getAdminResults(
          {
            patientId: patient.id,
            limit: PAGE_SIZE,
            offset,
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setResults(response.data);
        setPagination(response.pagination);

      } catch (error) {

        if (controller.signal.aborted) return;

        setResults([]);
        setPagination(INITIAL_PAGINATION);

        setError(
          error instanceof Error
            ? error.message
            : 'No fue posible consultar el historial.',
        );

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }

    }

    void loadResults();

    return () => controller.abort();

  }, [patient.id, offset, refreshKey]);

  /* ============================================================
     CERRAR CON ESCAPE
  ============================================================ */

  useEffect(() => {

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('keydown', handleEscape);
    };

  }, [onClose]);

  function handleRefresh() {
    if (loading) return;

    setLoading(true);
    setRefreshKey((previous) => previous + 1);
  }

  function handlePageChange(newOffset: number) {
    if (
      loading ||
      newOffset < 0 ||
      newOffset === offset
    ) {
      return;
    }

    setLoading(true);
    setOffset(newOffset);
  }

  const currentPage =
    Math.floor(pagination.offset / pagination.limit) + 1;

  const primaryButton =
    'inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b376d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#124987] disabled:cursor-not-allowed disabled:opacity-50';

  const secondaryButton =
    'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0b376d] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

  return (

    <div className="fixed inset-0 z-[60] flex justify-end">

      {/* FONDO */}

      <div
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* PANEL LATERAL */}

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="patient-detail-title"
        className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
      >

        {/* ENCABEZADO */}

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eef4fb] text-[#0b376d]">

              <UserRound size={24} />

            </div>

            <div>

              <h2
                id="patient-detail-title"
                className="text-lg font-bold text-[#0b376d]"
              >
                Detalle del paciente
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Información e historial de resultados
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle del paciente"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100"
          >

            <X size={22} />

          </button>

        </header>

        {/* CONTENIDO */}

        <div className="flex-1 space-y-6 overflow-y-auto bg-slate-50/60 p-5 sm:p-6">

          {/* INFORMACIÓN DEL PACIENTE */}

          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">

            <div className="flex items-center gap-4">

              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#eef4fb] text-xl font-bold text-[#0b376d]">

                {getInitials(patient.name)}

              </div>

              <div className="min-w-0 flex-1">

                <h3 className="break-words text-lg font-bold text-[#0b376d]">

                  {patient.name}

                </h3>

                <span
                  className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                    patient.isActive
                      ? 'bg-green-50 text-green-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >

                  {patient.isActive
                    ? 'Cuenta activa'
                    : 'Cuenta inactiva'}

                </span>

              </div>

            </div>

            <hr className="border-slate-100" />

            <div className="grid gap-5 sm:grid-cols-2">

              <div>

                <p className="flex items-center gap-1.5 text-xs text-slate-500">

                  <Mail size={14} />

                  Correo electrónico

                </p>

                <p className="mt-1 break-all text-sm font-medium text-slate-700">

                  {patient.email}

                </p>

              </div>

              <div>

                <p className="flex items-center gap-1.5 text-xs text-slate-500">

                  <CalendarDays size={14} />

                  Fecha de nacimiento

                </p>

                <p className="mt-1 text-sm font-medium text-slate-700">

                  {formatDate(patient.birthDate)}

                </p>

              </div>

              <div>

                <p className="flex items-center gap-1.5 text-xs text-slate-500">

                  <CalendarDays size={14} />

                  Fecha de registro

                </p>

                <p className="mt-1 text-sm font-medium text-slate-700">

                  {formatDateTime(patient.createdAt)}

                </p>

              </div>

            </div>

          </section>

          {/* HISTORIAL */}

          <section className="space-y-4">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>

                <h3 className="font-bold text-[#0b376d]">
                  Historial de resultados
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Documentos clínicos vinculados al paciente.
                </p>

              </div>

              <button
                type="button"
                onClick={() => onUploadResult(patient)}
                disabled={!patient.isActive}
                className={primaryButton}
              >

                <FileUp size={16} />

                Cargar resultado

              </button>

            </div>

            {!patient.isActive && (

              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">

                <AlertCircle
                  size={17}
                  className="shrink-0"
                />

                La cuenta está inactiva. Puedes consultar
                su historial, pero no cargar nuevos
                resultados desde este módulo.

              </div>

            )}

            {/* ACTUALIZAR */}

            <div className="flex justify-end">

              <button
                type="button"
                disabled={loading}
                onClick={handleRefresh}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#0b376d] disabled:opacity-50"
              >

                <RefreshCw
                  size={14}
                  className={loading ? 'animate-spin' : ''}
                />

                Actualizar historial

              </button>

            </div>

            {/* CARGANDO */}

            {loading ? (

              <div
                role="status"
                className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-6"
              >

                <Loader2
                  size={28}
                  className="animate-spin text-[#0b376d]"
                />

                <p className="text-sm text-slate-500">
                  Consultando resultados...
                </p>

              </div>

            ) : error ? (

              /* ERROR */

              <div
                role="alert"
                className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4"
              >

                <div className="flex items-start gap-2">

                  <AlertCircle
                    size={18}
                    className="shrink-0 text-red-600"
                  />

                  <p className="text-sm text-red-700">
                    {error}
                  </p>

                </div>

                <button
                  type="button"
                  onClick={handleRefresh}
                  className={secondaryButton}
                >

                  Reintentar

                </button>

              </div>

            ) : results.length === 0 ? (

              /* SIN RESULTADOS */

              <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">

                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef4fb] text-[#0b376d]">

                  <FileText size={26} />

                </div>

                <h4 className="font-semibold text-[#0b376d]">

                  {offset === 0
                    ? 'Sin resultados registrados'
                    : 'Sin resultados en esta página'}

                </h4>

                <p className="mt-2 max-w-xs text-sm text-slate-500">

                  {offset === 0
                    ? 'Los documentos clínicos vinculados aparecerán en este apartado.'
                    : 'Regresa a la página anterior para consultar los documentos.'}

                </p>

              </div>

            ) : (

              /* DOCUMENTOS */

              <div className="space-y-3">

                {results.map((result) => {

                  const branchName =
                    branches.find(
                      (branch) =>
                        branch.id === result.branchId,
                    )?.name ?? 'Sucursal no disponible';

                  const canViewFile =
                    result.status === 'draft' ||
                    result.status === 'published';

                  return (

                    <article
                      key={result.id}
                      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4"
                    >

                      {/* DOCUMENTO */}

                      <div className="flex flex-wrap items-start gap-3">

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">

                          <FileText size={22} />

                        </div>

                        <div className="min-w-0 flex-1">

                          <h4 className="break-words text-sm font-semibold text-[#0b376d]">

                            {result.title}

                          </h4>

                          <p className="mt-1 break-all text-xs text-slate-500">

                            Folio: {result.externalFolio}

                          </p>

                          <p className="mt-1 text-xs text-slate-400">

                            PDF · {formatFileSize(result.sizeBytes)}

                          </p>

                        </div>

                        <ResultStatusBadge
                          status={result.status}
                        />

                      </div>

                      <hr className="border-slate-100" />

                      {/* INFORMACIÓN */}

                      <div className="grid gap-3 sm:grid-cols-2">

                        <div>

                          <p className="flex items-center gap-1.5 text-xs text-slate-500">

                            <Building2 size={14} />

                            Sucursal

                          </p>

                          <p className="mt-1 text-sm font-medium text-slate-700">

                            {branchName}

                          </p>

                        </div>

                        <div>

                          <p className="flex items-center gap-1.5 text-xs text-slate-500">

                            <CalendarDays size={14} />

                            Fecha del resultado

                          </p>

                          <p className="mt-1 text-sm font-medium text-slate-700">

                            {formatDate(result.resultDate)}

                          </p>

                        </div>

                      </div>

                      {/* ACCIONES */}

                      <div className="flex flex-wrap gap-2">

                        <button
                          type="button"
                          onClick={() =>
                            onViewResult(result.id)
                          }
                          className={`${secondaryButton} flex-1`}
                        >

                          <Eye size={16} />

                          Ver detalle

                        </button>

                        {canViewFile && (

                          <a
                            href={getAdminResultFileUrl(
                              result.id,
                              true,
                            )}
                            className={`${secondaryButton} flex-1`}
                          >

                            <Download size={16} />

                            Descargar PDF

                          </a>

                        )}

                      </div>

                    </article>

                  );

                })}

              </div>

            )}

            {/* PAGINACIÓN */}

            {!loading &&
              !error &&
              (pagination.offset > 0 ||
                pagination.hasMore) && (

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">

                <button
                  type="button"
                  disabled={pagination.offset === 0}
                  onClick={() =>
                    handlePageChange(
                      Math.max(
                        0,
                        pagination.offset - pagination.limit,
                      ),
                    )
                  }
                  className={secondaryButton}
                >

                  <ChevronLeft size={16} />

                  Anterior

                </button>

                <span className="text-xs font-medium text-slate-500">

                  Página {currentPage}

                </span>

                <button
                  type="button"
                  disabled={!pagination.hasMore}
                  onClick={() =>
                    handlePageChange(
                      pagination.offset + pagination.limit,
                    )
                  }
                  className={secondaryButton}
                >

                  Siguiente

                  <ChevronRight size={16} />

                </button>

              </div>

            )}

          </section>

          {/* CONFIDENCIALIDAD */}

          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">

            <ShieldCheck
              size={20}
              className="shrink-0 text-[#0b376d]"
            />

            <p className="text-xs leading-relaxed text-slate-600">
              La información clínica del paciente es
              confidencial. Verifica siempre la identidad
              del destinatario antes de cargar o publicar
              documentos.
            </p>

          </div>

        </div>

        {/* PIE DEL PANEL */}

        <footer className="flex shrink-0 justify-end border-t border-slate-100 bg-white p-4 sm:p-5">

          <button
            type="button"
            onClick={onClose}
            className={secondaryButton}
          >

            Cerrar

          </button>

        </footer>

      </aside>

    </div>

  );

}