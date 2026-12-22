'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  Search,
  Filter,
  RotateCcw,
} from 'lucide-react';

import type {
  UserStatus,
  UserFilters,
} from '@/lib/users/client/types';

interface Props {
  loading?: boolean;
  onSearch: (filters: UserFilters) => void;
}

const inputClassName =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#0b376d] focus:ring-2 focus:ring-[#0b376d]/10 disabled:opacity-50';

export default function UsersFilters({
  loading = false,
  onSearch,
}: Props) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<UserStatus | ''>('');

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    onSearch({
      search: search.trim() || undefined,
      status: status || undefined,
    });
  }

  function handleClear() {
    setSearch('');
    setStatus('');

    onSearch({});
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

      <div className="mb-5 flex items-center gap-2">
        <Filter className="h-5 w-5 text-[#0b376d]" />

        <h2 className="font-semibold text-[#0b376d]">
          Filtros de búsqueda
        </h2>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

          <div className="space-y-1.5">

            <label
              htmlFor="user-search"
              className="text-sm font-medium text-slate-700"
            >
              Buscar usuario
            </label>

            <div className="relative">

              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                id="user-search"
                type="search"
                value={search}
                maxLength={150}
                disabled={loading}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Nombre o correo electrónico"
                className={`${inputClassName} pl-9`}
              />

            </div>

          </div>

          <div className="space-y-1.5">

            <label
              htmlFor="user-status"
              className="text-sm font-medium text-slate-700"
            >
              Estado
            </label>

            <select
              id="user-status"
              value={status}
              disabled={loading}
              onChange={(event) =>
                setStatus(
                  event.target.value as UserStatus | '',
                )
              }
              className={inputClassName}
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

        </div>

        <div className="flex flex-wrap justify-end gap-3">

          <button
            type="button"
            disabled={loading}
            onClick={handleClear}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Limpiar
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            Buscar
          </button>

        </div>

      </form>

    </section>
  );
}