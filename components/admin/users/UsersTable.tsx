'use client';

import {
  Users,
  Pencil,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

import type {
  StaffUser,
} from '@/lib/users/client/types';

import UserRoleBadge from './UserRoleBadge';

interface Props {
  users: StaffUser[];
  loading?: boolean;
  currentUserId: string;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onEdit: (user: StaffUser) => void;
}

/* ============================================================
   FORMATEADORES
============================================================ */

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'U'
  );
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'No disponible';
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  }).format(date);
}

/* ============================================================
   TABLA DE USUARIOS
============================================================ */

export default function UsersTable({
  users,
  loading = false,
  currentUserId,
  page,
  pageSize,
  total,
  onPageChange,
  onEdit,
}: Props) {

  const totalPages = Math.max(
    1,
    Math.ceil(total / pageSize),
  );

  const from = total === 0
    ? 0
    : (page - 1) * pageSize + 1;

  const to = Math.min(
    page * pageSize,
    total,
  );

  const paginationButton =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40';

  return (

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">

        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef4fb] text-[#0b376d]">

            <Users className="h-5 w-5" />

          </div>

          <div>

            <h2 className="font-semibold text-[#0b376d]">
              Personal registrado
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Administración de cuentas y accesos.
            </p>

          </div>

        </div>

        {!loading && (
          <span className="text-xs font-medium text-slate-500">
            {total} {total === 1 ? 'usuario' : 'usuarios'}
          </span>
        )}

      </div>

      {/* CARGANDO */}

      {loading ? (

        <div
          role="status"
          className="flex min-h-64 flex-col items-center justify-center gap-3 p-6"
        >

          <Loader2 className="h-8 w-8 animate-spin text-[#0b376d]" />

          <p className="text-sm text-slate-500">
            Consultando usuarios...
          </p>

        </div>

      ) : users.length === 0 ? (

        /* SIN RESULTADOS */

        <div className="flex min-h-64 flex-col items-center justify-center p-6 text-center">

          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eef4fb] text-[#0b376d]">

            <Users className="h-8 w-8" />

          </div>

          <h3 className="font-semibold text-[#0b376d]">
            No se encontraron usuarios
          </h3>

          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Intenta modificar los filtros de búsqueda
            o registra una nueva cuenta administrativa.
          </p>

        </div>

      ) : (

        /* TABLA */

        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px] text-left">

            <thead className="border-b border-slate-100 bg-slate-50">

              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">

                <th className="px-5 py-4">
                  Usuario
                </th>

                <th className="px-5 py-4">
                  Correo electrónico
                </th>

                <th className="px-5 py-4">
                  Rol
                </th>

                <th className="px-5 py-4">
                  Estado
                </th>

                <th className="px-5 py-4">
                  Registro
                </th>

                <th className="px-5 py-4 text-right">
                  Acciones
                </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">

              {users.map((user) => {

                const isCurrentUser =
                  user.id === currentUserId;

                return (

                  <tr
                    key={user.id}
                    className="transition hover:bg-slate-50/70"
                  >

                    {/* USUARIO */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eef4fb] text-xs font-bold text-[#0b376d]">

                          {getInitials(user.name)}

                        </div>

                        <div className="min-w-0">

                          <p className="text-sm font-semibold text-slate-800">
                            {user.name}
                          </p>

                          {isCurrentUser && (

                            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#0b376d]">

                              <ShieldCheck className="h-3.5 w-3.5" />

                              Tu cuenta

                            </span>

                          )}

                        </div>

                      </div>

                    </td>

                    {/* CORREO */}

                    <td className="px-5 py-4">

                      <p className="break-all text-sm text-slate-600">
                        {user.email}
                      </p>

                    </td>

                    {/* ROL */}

                    <td className="px-5 py-4">

                      <UserRoleBadge role={user.role} />

                    </td>

                    {/* ESTADO */}

                    <td className="px-5 py-4">

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          user.isActive
                            ? 'bg-green-50 text-green-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >

                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            user.isActive
                              ? 'bg-green-500'
                              : 'bg-slate-400'
                          }`}
                        />

                        {user.isActive
                          ? 'Activo'
                          : 'Inactivo'}

                      </span>

                    </td>

                    {/* FECHA */}

                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">

                      {formatDate(user.createdAt)}

                    </td>

                    {/* ACCIONES */}

                    <td className="px-5 py-4 text-right">

                      <button
                        type="button"
                        onClick={() => onEdit(user)}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0b376d] transition hover:border-blue-200 hover:bg-blue-50"
                      >

                        <Pencil className="h-3.5 w-3.5" />

                        Editar

                      </button>

                    </td>

                  </tr>

                );

              })}

            </tbody>

          </table>

        </div>

      )}

      {/* PAGINACIÓN */}

      {!loading && total > 0 && (

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-5 py-4">

          <p className="text-xs text-slate-500">

            Mostrando {from}–{to} de {total} usuarios

          </p>

          <div className="flex items-center gap-3">

            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className={paginationButton}
            >

              <ChevronLeft className="h-4 w-4" />

              Anterior

            </button>

            <span className="text-xs font-medium text-slate-500">

              {page} de {totalPages}

            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className={paginationButton}
            >

              Siguiente

              <ChevronRight className="h-4 w-4" />

            </button>

          </div>

        </footer>

      )}

    </section>

  );

}