 'use client';

import { useEffect, useRef, useState } from 'react';

import {
  Search,
  UserRound,
  UserCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Mail,
  CalendarDays,
  ShieldCheck,
} from 'lucide-react';

import {
  lookupResultPatient,
  ResultsApiError,
} from '@/lib/results/client/api';

import type {
  ResultPatient,
} from '@/lib/results/client/types';

interface Props {
  branchId: string;
  selectedPatient: ResultPatient | null;
  onSelect: (patient: ResultPatient | null) => void;
  disabled?: boolean;
}

function formatBirthDate(value: string) {
  const date = new Date(`${value}T12:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export default function PatientLookup({
  branchId,
  selectedPatient,
  onSelect,
  disabled = false,
}: Props) {
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');

  const [candidate, setCandidate] =
    useState<ResultPatient | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => requestRef.current?.abort();
  }, []);

  useEffect(() => {
    requestRef.current?.abort();

    setEmail('');
    setBirthDate('');
    setCandidate(null);
    setError('');
    setNotFound(false);
    setLoading(false);
  }, [branchId]);

  function clearSearchResult() {
    requestRef.current?.abort();
    setLoading(false);
    setCandidate(null);
    setError('');
    setNotFound(false);
  }

  async function handleSearch() {
    if (disabled || loading) return;

    setError('');
    setNotFound(false);
    setCandidate(null);

    if (!branchId) {
      setError('Selecciona primero una sucursal.');
      return;
    }

    if (!email.trim() || !birthDate) {
      setError(
        'Ingresa el correo electrónico y la fecha de nacimiento.',
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    requestRef.current?.abort();

    const controller = new AbortController();

    requestRef.current = controller;

    setLoading(true);

    try {
      const patient = await lookupResultPatient(
        {
          branchId,
          email: email.trim(),
          birthDate,
        },
        controller.signal,
      );

      if (controller.signal.aborted) return;

      setCandidate(patient);
    } catch (err) {
      if (controller.signal.aborted) return;

      if (
        err instanceof ResultsApiError &&
        err.status === 404
      ) {
        setNotFound(true);
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible buscar al paciente.',
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  function handleConfirm() {
    if (!candidate || disabled || loading || !branchId) {
      return;
    }

    onSelect(candidate);

    setCandidate(null);
    setError('');
    setNotFound(false);
  }

  function handleRemove() {
    if (disabled) return;

    requestRef.current?.abort();

    onSelect(null);

    setCandidate(null);
    setEmail('');
    setBirthDate('');
    setError('');
    setNotFound(false);
    setLoading(false);
  }

  const fieldsDisabled =
    disabled || loading || !branchId;

  return (
    <div className="space-y-4">

      {/* ENCABEZADO */}
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0b376d]/10">
          <UserRound className="h-5 w-5 text-[#0b376d]" />
        </div>

        <div>
          <h3 className="font-semibold text-[#0b376d]">
            Vincular paciente
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Busca y confirma la cuenta a la que pertenece
            el resultado clínico.
          </p>
        </div>
      </div>

      {/* PACIENTE CONFIRMADO */}
      {selectedPatient ? (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4">

          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-green-700">
              <CheckCircle2 className="h-5 w-5" />
              Paciente seleccionado
            </div>

            <button
              type="button"
              disabled={disabled}
              onClick={handleRemove}
              aria-label="Quitar paciente seleccionado"
              className="rounded-lg p-1.5 text-green-700 hover:bg-green-100 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-2">

            <p className="font-semibold text-slate-800">
              {selectedPatient.name}
            </p>

            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Mail className="h-4 w-4 shrink-0" />

              <span className="break-all">
                {selectedPatient.email}
              </span>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-600">
              <CalendarDays className="h-4 w-4 shrink-0" />

              {formatBirthDate(selectedPatient.birthDate)}
            </div>

            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                selectedPatient.isActive
                  ? 'bg-green-100 text-green-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {selectedPatient.isActive
                ? 'Cuenta activa'
                : 'Cuenta inactiva'}
            </span>

          </div>

          {!selectedPatient.isActive && (
            <p className="mt-3 text-xs text-amber-700">
              Puedes guardar el resultado como borrador,
              pero no podrás publicarlo hasta que la cuenta
              esté activa.
            </p>
          )}

        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">

          {/* SUCURSAL REQUERIDA */}
          {!branchId && (
            <div className="flex items-center gap-2 text-sm text-amber-700">
              <AlertCircle className="h-4 w-4 shrink-0" />

              Selecciona una sucursal para buscar al paciente.
            </div>
          )}

          {/* CORREO ELECTRÓNICO */}
          <div className="space-y-1.5">
            <label
              htmlFor="result-patient-email"
              className="text-sm font-medium text-slate-700"
            >
              Correo electrónico
            </label>

            <input
              id="result-patient-email"
              type="email"
              autoComplete="off"
              value={email}
              disabled={fieldsDisabled}
              onChange={(event) => {
                setEmail(event.target.value);
                clearSearchResult();
              }}
              placeholder="paciente@correo.com"
              maxLength={254}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#0b376d] focus:ring-2 focus:ring-[#0b376d]/10 disabled:bg-slate-100 disabled:opacity-60"
            />
          </div>

          {/* FECHA DE NACIMIENTO */}
          <div className="space-y-1.5">
            <label
              htmlFor="result-patient-birth-date"
              className="text-sm font-medium text-slate-700"
            >
              Fecha de nacimiento
            </label>

            <input
              id="result-patient-birth-date"
              type="date"
              value={birthDate}
              disabled={fieldsDisabled}
              onChange={(event) => {
                setBirthDate(event.target.value);
                clearSearchResult();
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#0b376d] focus:ring-2 focus:ring-[#0b376d]/10 disabled:bg-slate-100 disabled:opacity-60"
            />
          </div>

          {/* BOTÓN DE BÚSQUEDA */}
          <button
            type="button"
            disabled={
              fieldsDisabled ||
              !email.trim() ||
              !birthDate
            }
            onClick={handleSearch}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}

            {loading
              ? 'Buscando paciente...'
              : 'Buscar paciente'}
          </button>

          {/* ERROR */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

              {error}
            </div>
          )}

          {/* PACIENTE NO ENCONTRADO */}
          {notFound && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 p-3"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                <AlertCircle className="h-4 w-4" />

                No se encontró una cuenta
              </div>

              <p className="mt-2 text-xs leading-relaxed text-amber-700">
                Verifica los datos ingresados. Si el paciente
                todavía no tiene una cuenta, puedes guardar
                el resultado como borrador y vincularlo
                posteriormente.
              </p>
            </div>
          )}

          {/* RESULTADO DE LA BÚSQUEDA */}
          {candidate && (
            <div className="space-y-3 rounded-xl border border-blue-200 bg-white p-4">

              <div className="flex items-center gap-2 text-sm font-semibold text-[#0b376d]">
                <UserCheck className="h-5 w-5" />

                Cuenta encontrada
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-slate-800">
                  {candidate.name}
                </p>

                <p className="break-all text-sm text-slate-600">
                  {candidate.email}
                </p>

                <p className="text-sm text-slate-600">
                  {formatBirthDate(candidate.birthDate)}
                </p>

                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                    candidate.isActive
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {candidate.isActive
                    ? 'Cuenta activa'
                    : 'Cuenta inactiva'}
                </span>
              </div>

              <div className="flex items-start gap-2 rounded-lg bg-blue-50 p-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0b376d]" />

                <p className="text-xs leading-relaxed text-[#0b376d]">
                  Verifica que estos datos correspondan al
                  paciente identificado en el documento PDF
                  antes de confirmar.
                </p>
              </div>

              <button
                type="button"
                disabled={disabled || loading}
                onClick={handleConfirm}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />

                Confirmar paciente
              </button>

            </div>
          )}

        </div>
      )}

    </div>
  );
}