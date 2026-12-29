'use client';

import { useState } from 'react';
import { Search, RotateCcw } from 'lucide-react';

import {
  RESULT_STATUS_LABELS,
  type ResultBranch,
  type ResultFilters,
  type ResultStatus,
} from '@/lib/results/client/types';

interface Props {
  branches: ResultBranch[];
  loading?: boolean;
  onSearch: (filters: ResultFilters) => void;
}

const inputClassName =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#0b376d] focus:ring-2 focus:ring-[#0b376d]/10 disabled:opacity-50';

export default function ResultsFilters({
  branches,
  loading = false,
  onSearch,
}: Props) {
  const [externalFolio, setExternalFolio] = useState('');
  const [branchId, setBranchId] = useState('');
  const [status, setStatus] = useState<ResultStatus | ''>('');

  function handleSearch() {
    onSearch({
      externalFolio: externalFolio.trim() || undefined,
      branchId: branchId || undefined,
      status: status || undefined,
    });
  }

  function handleClear() {
    setExternalFolio('');
    setBranchId('');
    setStatus('');

    onSearch({});
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSearch();
      }}
      className="space-y-4 border-b border-slate-100 p-5"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

        {/* Folio externo */}
        <div>
          <label
            htmlFor="result-folio"
            className="mb-2 block text-sm font-medium text-slate-600"
          >
            Folio externo
          </label>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              id="result-folio"
              type="text"
              value={externalFolio}
              maxLength={80}
              disabled={loading}
              onChange={(event) =>
                setExternalFolio(event.target.value)
              }
              placeholder="Ej. LAB-2026-001"
              className={`${inputClassName} pl-10`}
            />
          </div>
        </div>

        {/* Sucursal */}
        <div>
          <label
            htmlFor="result-branch"
            className="mb-2 block text-sm font-medium text-slate-600"
          >
            Sucursal
          </label>

          <select
            id="result-branch"
            value={branchId}
            disabled={loading}
            onChange={(event) =>
              setBranchId(event.target.value)
            }
            className={inputClassName}
          >
            <option value="">
              Todas las sucursales
            </option>

            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
                {!branch.isActive ? ' (Inactiva)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Estado */}
        <div>
          <label
            htmlFor="result-status"
            className="mb-2 block text-sm font-medium text-slate-600"
          >
            Estado
          </label>

          <select
            id="result-status"
            value={status}
            disabled={loading}
            onChange={(event) =>
              setStatus(
                event.target.value as ResultStatus | '',
              )
            }
            className={inputClassName}
          >
            <option value="">Todos los estados</option>

            {Object.entries(RESULT_STATUS_LABELS).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ),
            )}
          </select>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={handleClear}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          Limpiar filtros
        </button>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#092c57] disabled:opacity-50"
        >
          <Search className="h-4 w-4" />
          Buscar
        </button>
      </div>
    </form>
  );
}