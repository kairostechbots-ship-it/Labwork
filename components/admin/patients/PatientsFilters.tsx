'use client';

import { useState, type FormEvent } from 'react';

import {
  Search,
  RotateCcw,
  Filter,
} from 'lucide-react';

import type {
  PatientFilters,
  PatientStatus,
} from '@/lib/patients/client/types';

interface Props {
  loading?: boolean;
  onSearch: (filters: PatientFilters) => void;
}

/* ============================================================
   FILTROS DE PACIENTES
============================================================ */

export default function PatientsFilters({
  loading = false,
  onSearch,
}: Props) {

  const [search, setSearch] = useState('');

  const [status, setStatus] =
    useState<PatientStatus | ''>('');

  /* ============================================================
     APLICAR FILTROS
  ============================================================ */

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    onSearch({
      search: search.trim() || undefined,
      status: status || undefined,
    });
  }

  /* ============================================================
     LIMPIAR FILTROS
  ============================================================ */

  function handleClear() {
    if (loading) return;

    setSearch('');
    setStatus('');

    onSearch({});
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">

      {/* ENCABEZADO */}

      <div className="mb-5 flex items-center gap-3">

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef4fb] text-[#0b376d]">

          <Filter size={19} />

        </div>

        <div>

          <h2 className="text-base font-semibold text-[#0b376d]">
            Buscar pacientes
          </h2>

          <p className="mt-0.5 text-xs text-slate-500">
            Encuentra pacientes registrados en el sistema.
          </p>

        </div>

      </div>

      {/* FORMULARIO */}

      <form
        onSubmit={handleSubmit}
        className="grid items-end gap-4 lg:grid-cols-[minmax(0,1fr)_200px_auto]"
      >

        {/* BUSCADOR */}

        <div>

          <label
            htmlFor="patient-search"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Nombre o correo electrónico
          </label>

          <div className="relative">

            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              id="patient-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Buscar paciente..."
              maxLength={150}
              autoComplete="off"
              disabled={loading}
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-11 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#0b376d] focus:ring-2 focus:ring-[#0b376d]/10 disabled:bg-slate-50 disabled:opacity-60"
            />

          </div>

        </div>

        {/* ESTADO DEL PACIENTE */}

        <div>

          <label
            htmlFor="patient-status"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Estado
          </label>

          <select
            id="patient-status"
            value={status}
            onChange={(event) =>
              setStatus(
                event.target.value as PatientStatus | '',
              )
            }
            disabled={loading}
            className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#0b376d] focus:ring-2 focus:ring-[#0b376d]/10 disabled:bg-slate-50 disabled:opacity-60"
          >

            <option value="">
              Todos los estados
            </option>

            <option value="active">
              Activos
            </option>

            <option value="inactive">
              Inactivos
            </option>

          </select>

        </div>

        {/* ACCIONES */}

        <div className="flex flex-wrap items-center gap-2">

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0b376d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#124987] disabled:cursor-not-allowed disabled:opacity-50 lg:flex-none"
          >

            <Search size={17} />

            Buscar

          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={loading}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 lg:flex-none"
          >

            <RotateCcw size={16} />

            Limpiar

          </button>

        </div>

      </form>

    </section>
  );
}