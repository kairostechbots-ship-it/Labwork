'use client';

import { useEffect, useState } from 'react';
import {
  FlaskConical,
  RefreshCw,
  Loader2,
  AlertCircle,
  Plus,
  X,
} from 'lucide-react';

import {
  getAdminResults,
  getResultBranches,
} from '@/lib/results/client/api';

import type {
  AdminResult,
  ResultBranch,
  ResultFilters,
  ResultPagination,
} from '@/lib/results/client/types';

import ResultsFilters from './ResultsFilters';
import ResultsTable from './ResultsTable';
import ResultUploadDialog from './ResultUploadDialog';
import ResultDetailDialog from './ResultDetailDialog';

const PAGE_SIZE = 25;

const INITIAL_PAGINATION: ResultPagination = {
  limit: PAGE_SIZE,
  offset: 0,
  hasMore: false,
};

export default function ResultsManager() {
  // Datos
  const [results, setResults] = useState<AdminResult[]>([]);
  const [branches, setBranches] = useState<ResultBranch[]>([]);

  // Filtros y paginación
  const [filters, setFilters] = useState<ResultFilters>({});
  const [offset, setOffset] = useState(0);
  const [pagination, setPagination] =
    useState<ResultPagination>(INITIAL_PAGINATION);

  // Estados de carga
  const [loading, setLoading] = useState(true);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [error, setError] = useState('');
  const [branchesError, setBranchesError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Formularios y detalle
  const [showUpload, setShowUpload] = useState(false);
  const [selectedResultId, setSelectedResultId] =
    useState<string | null>(null);

  // ==========================================
  // CONSULTAR SUCURSALES
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadBranches() {
      setBranchesLoading(true);
      setBranchesError('');

      try {
        const data = await getResultBranches(
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setBranches(data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setBranchesError(
          err instanceof Error
            ? err.message
            : 'No fue posible consultar las sucursales.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setBranchesLoading(false);
        }
      }
    }

    void loadBranches();

    return () => controller.abort();
  }, [refreshKey]);

  // ==========================================
  // CONSULTAR RESULTADOS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadResults() {
      setLoading(true);
      setError('');

      try {
        const response = await getAdminResults(
          {
            ...filters,
            limit: PAGE_SIZE,
            offset,
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setResults(response.data);
        setPagination(response.pagination);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'No fue posible consultar los resultados.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadResults();

    return () => controller.abort();
  }, [filters, offset, refreshKey]);

  // ==========================================
  // ACCIONES
  // ==========================================

  function handleSearch(newFilters: ResultFilters) {
    setOffset(0);
    setFilters(newFilters);
  }

  function handlePageChange(newOffset: number) {
    if (loading || newOffset < 0) return;

    setOffset(newOffset);
  }

  function handleRefresh() {
    setRefreshKey((previous) => previous + 1);
  }

  function handleOpenUpload() {
    setSelectedResultId(null);
    setShowUpload(true);
  }

  function handleCloseUpload() {
    setShowUpload(false);
  }
function handleUploadSuccess(result: AdminResult) {
  setShowUpload(false);
  setSelectedResultId(result.id);
  setOffset(0);
  setRefreshKey((previous) => previous + 1);
}
  function handleViewDetail(id: string) {
    setShowUpload(false);
    setSelectedResultId(id);
  }

  function handleCloseDetail() {
    setSelectedResultId(null);
  }

  const isLoading = loading || branchesLoading;

  return (
    <div className="space-y-6">

      {/* ENCABEZADO */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0b376d]/10 text-[#0b376d]">
            <FlaskConical className="h-6 w-6" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[#0b376d]">
              Resultados clínicos
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Gestiona los resultados de laboratorio de los pacientes.
            </p>
          </div>
        </div>

        {/* ACCIONES PRINCIPALES */}
        <div className="flex flex-wrap items-center gap-3">

          <button
            type="button"
            disabled={isLoading}
            onClick={handleRefresh}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                isLoading ? 'animate-spin' : ''
              }`}
            />

            Actualizar
          </button>

          <button
            type="button"
            disabled={
              branchesLoading ||
              Boolean(branchesError) ||
              branches.length === 0
            }
            onClick={handleOpenUpload}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />

            Cargar resultado
          </button>

        </div>
      </div>

      {/* ERROR DE SUCURSALES */}
      {branchesError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

          <div>
            <p className="font-semibold text-amber-800">
              No se pudieron consultar las sucursales
            </p>

            <p className="mt-1 text-sm text-amber-700">
              {branchesError}
            </p>

            <button
              type="button"
              onClick={handleRefresh}
              className="mt-2 text-sm font-semibold text-amber-800 underline"
            >
              Intentar nuevamente
            </button>
          </div>
        </div>
      )}

      {/* CONTENEDOR PRINCIPAL */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-100 p-5">
          <h2 className="text-lg font-semibold text-[#0b376d]">
            Resultados registrados
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Consulta y administra los documentos cargados en el sistema.
          </p>
        </div>

        {/* FILTROS */}
        <ResultsFilters
          branches={branches}
          loading={isLoading}
          onSearch={handleSearch}
        />

        {/* ESTADO DE CARGA */}
        {loading && (
          <div
            role="status"
            className="flex flex-col items-center justify-center gap-3 py-20"
          >
            <Loader2 className="h-8 w-8 animate-spin text-[#0b376d]" />

            <p className="text-sm text-slate-500">
              Consultando resultados...
            </p>
          </div>
        )}

        {/* ERROR DE RESULTADOS */}
        {!loading && error && (
          <div
            role="alert"
            className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

            <div>
              <p className="font-semibold text-red-700">
                No se pudieron cargar los resultados
              </p>

              <p className="mt-1 text-sm text-red-600">
                {error}
              </p>

              <button
                type="button"
                onClick={handleRefresh}
                className="mt-3 text-sm font-semibold text-red-700 underline"
              >
                Intentar nuevamente
              </button>
            </div>
          </div>
        )}

        {/* TABLA Y PAGINACIÓN */}
        {!loading && !error && (
          <ResultsTable
            results={results}
            branches={branches}
            pagination={pagination}
            loading={isLoading}
            onPageChange={handlePageChange}
            onViewDetail={handleViewDetail}
          />
        )}

      </section>

     {/* FORMULARIO DE CARGA */}
{showUpload && (
  <ResultUploadDialog
    branches={branches}
    onClose={handleCloseUpload}
    onSuccess={handleUploadSuccess}
  />
)}

      {/* DETALLE DEL RESULTADO */}
{selectedResultId && (
  <ResultDetailDialog
    key={selectedResultId}
    resultId={selectedResultId}
    branches={branches}
    onClose={handleCloseDetail}
    onUpdated={handleRefresh}
  />
)}

    </div>
  );
}