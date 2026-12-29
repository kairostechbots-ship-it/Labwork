'use client';

import {
  Users,
  UserRound,
  Mail,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Eye,
  FileUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from 'lucide-react';

import type {
  AdminPatient,
} from '@/lib/patients/client/types';

import type {
  ResultPagination,
} from '@/lib/results/client/types';

interface Props {
  patients: AdminPatient[];
  pagination: ResultPagination;
  loading?: boolean;
  onPageChange: (offset: number) => void;
  onViewPatient: (patient: AdminPatient) => void;
  onUploadResult: (patient: AdminPatient) => void;
}

/* ============================================================
   FORMATEADORES
============================================================ */

function formatBirthDate(value: string | null): string {
  if (!value) return 'No registrada';

  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return 'No registrada';
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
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
   TABLA DE PACIENTES
============================================================ */

export default function PatientsTable({
  patients,
  pagination,
  loading = false,
  onPageChange,
  onViewPatient,
  onUploadResult,
}: Props) {

  const currentPage =
    Math.floor(pagination.offset / pagination.limit) + 1;

  const canGoBack = pagination.offset > 0;

  const canGoNext = pagination.hasMore;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

      {/* ENCABEZADO */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eef4fb] text-[#0b376d]">

            <Users size={21} />

          </div>

          <div>

            <h2 className="text-base font-semibold text-[#0b376d]">
              Pacientes registrados
            </h2>

            <p className="mt-0.5 text-xs text-slate-500">
              Consulta su información y resultados clínicos.
            </p>

          </div>

        </div>

        {!loading && patients.length > 0 && (

          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">

            {patients.length}{' '}
            {patients.length === 1
              ? 'paciente en esta página'
              : 'pacientes en esta página'}

          </span>

        )}

      </div>

      {/* ESTADO DE CARGA */}

      {loading ? (

        <div
          role="status"
          className="flex min-h-64 flex-col items-center justify-center gap-3 p-8"
        >

          <Loader2
            size={30}
            className="animate-spin text-[#0b376d]"
          />

          <p className="text-sm text-slate-500">
            Consultando pacientes...
          </p>

        </div>

      ) : patients.length === 0 ? (

        /* ESTADO VACÍO */

        <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">

          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">

            <Users size={30} />

          </div>

          <h3 className="font-semibold text-[#0b376d]">
            No se encontraron pacientes
          </h3>

          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Intenta modificar los filtros de búsqueda
            o consulta nuevamente el listado.
          </p>

        </div>

      ) : (

        /* TABLA */

        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px] text-left">

            <thead className="border-b border-slate-100 bg-slate-50/80">

              <tr>

                <th
                  scope="col"
                  className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Paciente
                </th>

                <th
                  scope="col"
                  className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Correo electrónico
                </th>

                <th
                  scope="col"
                  className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Fecha de nacimiento
                </th>

                <th
                  scope="col"
                  className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Estado
                </th>

                <th
                  scope="col"
                  className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Acciones
                </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">

              {patients.map((patient) => (

                <tr
                  key={patient.id}
                  className="transition hover:bg-slate-50/70"
                >

                  {/* PACIENTE */}

                  <td className="px-6 py-4">

                    <div className="flex items-center gap-3">

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eef4fb] text-sm font-bold text-[#0b376d]">

                        {getInitials(patient.name)}

                      </div>

                      <div>

                        <p className="text-sm font-semibold text-slate-800">

                          {patient.name}

                        </p>

                        <div className="mt-1 flex items-center gap-1 text-xs text-slate-400">

                          <UserRound size={12} />

                          Paciente

                        </div>

                      </div>

                    </div>

                  </td>

                  {/* CORREO */}

                  <td className="px-5 py-4">

                    <div className="flex items-center gap-2 text-sm text-slate-600">

                      <Mail
                        size={15}
                        className="shrink-0 text-slate-400"
                      />

                      <span className="max-w-[220px] break-all">

                        {patient.email}

                      </span>

                    </div>

                  </td>

                  {/* FECHA DE NACIMIENTO */}

                  <td className="whitespace-nowrap px-5 py-4">

                    <div className="flex items-center gap-2 text-sm text-slate-600">

                      <CalendarDays
                        size={15}
                        className="shrink-0 text-slate-400"
                      />

                      {formatBirthDate(patient.birthDate)}

                    </div>

                  </td>

                  {/* ESTADO */}

                  <td className="px-5 py-4">

                    {patient.isActive ? (

                      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">

                        <CheckCircle2 size={13} />

                        Activo

                      </span>

                    ) : (

                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">

                        <XCircle size={13} />

                        Inactivo

                      </span>

                    )}

                  </td>

                  {/* ACCIONES */}

                  <td className="px-6 py-4">

                    <div className="flex items-center justify-end gap-2">

                      <button
                        type="button"
                        onClick={() => onViewPatient(patient)}
                        aria-label={`Ver paciente ${patient.name}`}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0b376d] transition hover:border-[#0b376d]/30 hover:bg-[#eef4fb]"
                      >

                        <Eye size={15} />

                        Ver paciente

                      </button>

                      <button
                        type="button"
                        onClick={() => onUploadResult(patient)}
                        disabled={!patient.isActive}
                        aria-label={`Cargar resultado a ${patient.name}`}
                        title={
                          patient.isActive
                            ? 'Cargar resultado clínico'
                            : 'La cuenta del paciente está inactiva'
                        }
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0b376d] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#124987] disabled:cursor-not-allowed disabled:opacity-40"
                      >

                        <FileUp size={15} />

                        Cargar resultado

                      </button>

                    </div>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

      {/* PAGINACIÓN */}

      {!loading &&
        (patients.length > 0 || canGoBack) && (

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-5 py-4 sm:px-6">

          <p className="text-sm text-slate-500">

            {patients.length > 0 ? (
              <>
                Mostrando{' '}

                <span className="font-medium text-slate-700">

                  {pagination.offset + 1}

                </span>

                {' – '}

                <span className="font-medium text-slate-700">

                  {pagination.offset + patients.length}

                </span>

                {' pacientes'}
              </>
            ) : (
              'No hay pacientes en esta página.'
            )}

          </p>

          <div className="flex items-center gap-3">

            <button
              type="button"
              disabled={!canGoBack}
              onClick={() =>
                onPageChange(
                  Math.max(
                    0,
                    pagination.offset - pagination.limit,
                  ),
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >

              <ChevronLeft size={16} />

              Anterior

            </button>

            <span className="whitespace-nowrap text-xs font-semibold text-slate-600">

              Página {currentPage}

            </span>

            <button
              type="button"
              disabled={!canGoNext}
              onClick={() =>
                onPageChange(
                  pagination.offset + pagination.limit,
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >

              Siguiente

              <ChevronRight size={16} />

            </button>

          </div>

        </div>

      )}

    </section>
  );
}