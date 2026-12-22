'use client';

import {
  FileText,
  Eye,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserRound,
} from 'lucide-react';

import type {
  AdminResult,
  ResultBranch,
  ResultPagination,
} from '@/lib/results/client/types';

import ResultStatusBadge from './ResultStatusBadge';

interface Props {
  results: AdminResult[];
  branches: ResultBranch[];
  pagination: ResultPagination;
  loading?: boolean;
  onPageChange: (offset: number) => void;
  onViewDetail: (id: string) => void;
}

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00Z`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function formatFileSize(bytes: number) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  return `${(bytes / 1024).toFixed(1)} KB`;
}

const headings = [
  'Resultado',
  'Folio externo',
  'Sucursal',
  'Fecha',
  'Paciente',
  'Estado',
  'Acciones',
];

export default function ResultsTable({
  results,
  branches,
  pagination,
  loading = false,
  onPageChange,
  onViewDetail,
}: Props) {
  const { limit, offset, hasMore } = pagination;

  const currentPage = Math.floor(offset / limit) + 1;

  const branchNames = new Map(
    branches.map((branch) => [branch.id, branch.name]),
  );

  const firstResult = results.length > 0 ? offset + 1 : 0;
  const lastResult = offset + results.length;

  return (
    <div>

      {/* Tabla de resultados */}
      {results.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">

            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                {headings.map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="whitespace-nowrap px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {results.map((result) => (
                <tr
                  key={result.id}
                  className="transition hover:bg-slate-50"
                >

                  {/* Documento */}
                  <td className="px-5 py-4">
                    <div className="flex min-w-[200px] items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0b376d]/10">
                        <FileText className="h-5 w-5 text-[#0b376d]" />
                      </div>

                      <div>
                        <p className="font-semibold text-slate-800">
                          {result.title}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          PDF · {formatFileSize(result.sizeBytes)}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Folio externo */}
                  <td className="whitespace-nowrap px-5 py-4">
                    <span className="font-medium text-[#0b376d]">
                      {result.externalFolio}
                    </span>
                  </td>

                  {/* Sucursal */}
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                    {branchNames.get(result.branchId) ??
                      'Sucursal no disponible'}
                  </td>

                  {/* Fecha */}
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                    {formatDate(result.resultDate)}
                  </td>

                  {/* Paciente */}
                  <td className="whitespace-nowrap px-5 py-4">
                    {result.patientId ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700">
                        <UserCheck className="h-4 w-4" />
                        Vinculado
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <UserRound className="h-4 w-4" />
                        Sin vincular
                      </span>
                    )}
                  </td>

                  {/* Estado */}
                  <td className="px-5 py-4">
                    <ResultStatusBadge status={result.status} />
                  </td>

                  {/* Acciones */}
                  <td className="whitespace-nowrap px-5 py-4">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => onViewDetail(result.id)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0b376d] transition hover:border-[#0b376d] hover:bg-[#0b376d]/5 disabled:opacity-50"
                    >
                      <Eye className="h-4 w-4" />
                      Ver detalle
                    </button>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (

        /* Estado vacío */
        <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
            <FileText className="h-8 w-8 text-slate-400" />
          </div>

          <h3 className="font-semibold text-slate-700">
            No se encontraron resultados
          </h3>

          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Intenta modificar los filtros de búsqueda o
            carga un nuevo resultado de laboratorio.
          </p>
        </div>
      )}

      {/* Paginación */}
      <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row">

        <p className="text-sm text-slate-500">
          {results.length > 0
            ? `Mostrando resultados ${firstResult}–${lastResult}`
            : 'Sin resultados para mostrar'}
        </p>

        <div className="flex items-center gap-3">

          <button
            type="button"
            aria-label="Página anterior"
            disabled={offset === 0 || loading}
            onClick={() =>
              onPageChange(Math.max(0, offset - limit))
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span className="rounded-lg bg-[#0b376d]/5 px-3 py-2 text-sm font-semibold text-[#0b376d]">
            Página {currentPage}
          </span>

          <button
            type="button"
            aria-label="Página siguiente"
            disabled={!hasMore || loading}
            onClick={() => onPageChange(offset + limit)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

        </div>
      </div>
    </div>
  );
}