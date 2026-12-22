
'use client';

import { useCallback, useEffect, useState } from 'react';

import {
  CalendarDays,
  CheckCircle2,
  Link2,
  Loader2,
  Unplug,
  AlertCircle,
  Settings2,
  MapPin,
  House,
  RefreshCw,
} from 'lucide-react';

type Connection = {
  connected: boolean;
  googleEmail: string | null;
  connectedAt: string | null;
  mappingCount: number;
};

type Branch = {
  id: string;
  name: string;
};

type Calendar = {
  id: string;
  summary: string;
  primary?: boolean;
  timeZone?: string;
};

type Mapping = {
  key?: string;
  branchId: string | null;
  calendarId: string;
};

async function apiRequest<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    cache: 'no-store',
    ...init,
  });

  const body = await response.json();

  if (!response.ok) {
    throw new Error(
      body.error?.message ??
        'La solicitud no pudo completarse.',
    );
  }

  return body.data as T;
}

export default function GoogleCalendarSettings() {
  const [connection, setConnection] =
    useState<Connection | null>(null);

  const [branches, setBranches] =
    useState<Branch[]>([]);

  const [calendars, setCalendars] =
    useState<Calendar[]>([]);

  const [mappings, setMappings] =
    useState<Mapping[]>([]);

  const [loading, setLoading] = useState(true);

  const [disconnecting, setDisconnecting] =
    useState(false);

  const [savingKey, setSavingKey] =
    useState<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const currentConnection =
        await apiRequest<Connection>(
          '/api/admin/google-calendar',
        );

      setConnection(currentConnection);

      const [branchRows, mappingRows] =
        await Promise.all([
          apiRequest<Branch[]>(
            '/api/admin/branches',
          ),
          apiRequest<Mapping[]>(
            '/api/admin/google-calendar/mappings',
          ),
        ]);

      setBranches(branchRows);
      setMappings(mappingRows);

      if (currentConnection.connected) {
        const calendarRows =
          await apiRequest<Calendar[]>(
            '/api/admin/google-calendar/calendars',
          );

        setCalendars(calendarRows);
      } else {
        setCalendars([]);
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'No se pudo cargar la configuración.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (!success) return;

    const timeout = window.setTimeout(() => {
      setSuccess(null);
    }, 4000);

    return () => window.clearTimeout(timeout);
  }, [success]);

  function selectedCalendar(
    branchId: string | null,
  ) {
    return (
      mappings.find(
        (mapping) =>
          mapping.branchId === branchId,
      )?.calendarId ?? ''
    );
  }

  function isCalendarAssigned(
    calendarId: string,
    branchId: string | null,
  ) {
    return mappings.some(
      (mapping) =>
        mapping.calendarId === calendarId &&
        mapping.branchId !== branchId,
    );
  }

  function assignedBranchName(
    calendarId: string,
  ) {
    const mapping = mappings.find(
      (item) => item.calendarId === calendarId,
    );

    if (!mapping) return '';

    if (mapping.branchId === null) {
      return 'Tomas a domicilio';
    }

    return (
      branches.find(
        (branch) =>
          branch.id === mapping.branchId,
      )?.name ?? 'Otra sucursal'
    );
  }

  async function updateMapping(
    branchId: string | null,
    calendarId: string,
  ) {
    if (savingKey !== null || disconnecting) {
      return;
    }

    if (
      calendarId &&
      isCalendarAssigned(calendarId, branchId)
    ) {
      setError(
        'Este calendario ya está asignado a otra sucursal.',
      );
      return;
    }

    const key = branchId ?? 'home';

    setSavingKey(key);
    setError(null);
    setSuccess(null);

    try {
      if (calendarId) {
        await apiRequest(
          '/api/admin/google-calendar/mappings',
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              branchId,
              calendarId,
            }),
          },
        );

        setSuccess(
          'Calendario asignado correctamente.',
        );
      } else {
        const query = branchId
          ? `branchId=${encodeURIComponent(branchId)}`
          : 'target=home';

        const response = await fetch(
          `/api/admin/google-calendar/mappings?${query}`,
          {
            method: 'DELETE',
          },
        );

        if (
          !response.ok &&
          response.status !== 404
        ) {
          const body = await response.json();

          throw new Error(
            body.error?.message ??
              'No se pudo quitar la asignación.',
          );
        }

        setSuccess(
          'Asignación eliminada correctamente.',
        );
      }

      await loadSettings();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'No se pudo guardar la asignación.',
      );
    } finally {
      setSavingKey(null);
    }
  }

  async function disconnect() {
    if (disconnecting || savingKey !== null) {
      return;
    }

    const confirmed = window.confirm(
      '¿Quieres desconectar la cuenta de Google Calendar? LabWork dejará de consultar y sincronizar eventos con esta conexión.',
    );

    if (!confirmed) return;

    setDisconnecting(true);
    setError(null);
    setSuccess(null);

    try {
      await apiRequest(
        '/api/admin/google-calendar',
        {
          method: 'DELETE',
        },
      );

      setSuccess(
        'Cuenta desconectada correctamente.',
      );

      await loadSettings();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'No se pudo desconectar la cuenta.',
      );
    } finally {
      setDisconnecting(false);
    }
  }

  const targets = [
    ...branches.map((branch) => ({
      id: branch.id,
      name: branch.name,
      branchId: branch.id,
    })),
    {
      id: 'home',
      name: 'Tomas a domicilio',
      branchId: null,
    },
  ];

  const assignedCount = targets.filter(
    (target) =>
      Boolean(selectedCalendar(target.branchId)),
  ).length;

  return (
    <div className="space-y-6">

      {/* MENSAJES */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

          <div>
            <p className="font-semibold">
              No se pudo completar la operación
            </p>

            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />

          <p className="font-medium">
            {success}
          </p>
        </div>
      )}

      {/* CONEXIÓN DE GOOGLE */}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">

          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#0b376d]">
              <Link2 className="h-5 w-5" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Conexión de Google
              </h2>

              <p className="mt-0.5 text-sm text-slate-500">
                Administra la cuenta vinculada a LabWork.
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={
              loading ||
              disconnecting ||
              savingKey !== null
            }
            onClick={() => void loadSettings()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading ? 'animate-spin' : ''
              }`}
            />

            Actualizar
          </button>

        </div>

        <div className="p-5 sm:p-6">

          {loading && !connection ? (
            <div className="flex items-center gap-3 py-4 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin" />

              Consultando conexión...
            </div>
          ) : connection?.connected ? (

            <div className="flex flex-wrap items-center justify-between gap-5">

              <div className="flex items-center gap-4">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>

                <div>

                  <div className="flex flex-wrap items-center gap-2">

                    <h3 className="font-bold text-slate-800">
                      Cuenta conectada
                    </h3>

                    <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                      Vinculada
                    </span>

                  </div>

                  <p className="mt-1 break-all text-sm text-slate-600">
                    {connection.googleEmail}
                  </p>

                  {connection.connectedAt && (
                    <p className="mt-1 text-xs text-slate-400">
                      Conectada el{' '}
                      {new Date(
                        connection.connectedAt,
                      ).toLocaleDateString('es-MX', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        timeZone:
                          'America/Mexico_City',
                      })}
                    </p>
                  )}

                </div>

              </div>

              <button
                type="button"
                onClick={() => void disconnect()}
                disabled={
                  disconnecting ||
                  loading ||
                  savingKey !== null
                }
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                {disconnecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Unplug className="h-4 w-4" />
                )}

                {disconnecting
                  ? 'Desconectando...'
                  : 'Desconectar cuenta'}
              </button>

            </div>

          ) : connection ? (

            <div className="flex flex-wrap items-center justify-between gap-5">

              <div className="flex items-center gap-4">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <CalendarDays className="h-6 w-6" />
                </div>

                <div>

                  <h3 className="font-bold text-slate-800">
                    Conecta la cuenta institucional
                  </h3>

                  <p className="mt-1 max-w-lg text-sm text-slate-500">
                    Autoriza a LabWork para consultar
                    y administrar los eventos de Google
                    Calendar.
                  </p>

                </div>

              </div>

              <a
                href="/api/admin/google-calendar/connect"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0b376d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#185f9b]"
              >
                <Link2 className="h-4 w-4" />

                Conectar Google
              </a>

            </div>

          ) : (
            <p className="text-sm text-slate-500">
              No se pudo determinar el estado de
              la conexión. Intenta actualizar.
            </p>
          )}

        </div>

      </section>

      {/* RESUMEN */}

      {connection?.connected && (
        <div className="grid gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between">

              <p className="text-sm font-medium text-slate-500">
                Calendarios disponibles
              </p>

              <CalendarDays className="h-5 w-5 text-[#185f9b]" />

            </div>

            <p className="mt-3 text-3xl font-bold text-[#0b376d]">
              {calendars.length}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Con permisos de escritura
            </p>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between">

              <p className="text-sm font-medium text-slate-500">
                Asignados
              </p>

              <CheckCircle2 className="h-5 w-5 text-green-600" />

            </div>

            <p className="mt-3 text-3xl font-bold text-slate-900">
              {assignedCount}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Sucursales y servicios vinculados
            </p>

          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between">

              <p className="text-sm font-medium text-slate-500">
                Sin asignar
              </p>

              <AlertCircle className="h-5 w-5 text-amber-500" />

            </div>

            <p className="mt-3 text-3xl font-bold text-slate-900">
              {targets.length - assignedCount}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Pendientes de configuración
            </p>

          </div>

        </div>
      )}

      {/* ASIGNACIÓN DE CALENDARIOS */}

      {connection?.connected && (

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-100 p-5 sm:p-6">

            <div className="flex items-start gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0b376d]">
                <Settings2 className="h-5 w-5" />
              </div>

              <div>

                <h2 className="text-lg font-bold text-slate-900">
                  Calendarios por sucursal
                </h2>

                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  Selecciona un calendario independiente
                  para cada sucursal y para las tomas
                  a domicilio.
                </p>

              </div>

            </div>

          </div>

          {!loading && calendars.length === 0 && (
            <div className="mx-5 mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">

              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

              <div>

                <p className="font-semibold">
                  No hay calendarios disponibles
                </p>

                <p className="mt-1">
                  Crea un calendario en Google Calendar
                  o verifica que la cuenta conectada
                  tenga permisos de escritura.
                </p>

              </div>

            </div>
          )}

          <div className="divide-y divide-slate-100 px-5 sm:px-6">

            {targets.map((target) => {
              const currentCalendar =
                selectedCalendar(target.branchId);

              const isSaving =
                savingKey === target.id;

              const missingCalendar =
                Boolean(currentCalendar) &&
                !calendars.some(
                  (calendar) =>
                    calendar.id === currentCalendar,
                );

              return (
                <div
                  key={target.id}
                  className="grid gap-4 py-5 lg:grid-cols-[1fr_1.4fr] lg:items-center"
                >

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">

                      {target.branchId === null ? (
                        <House className="h-5 w-5" />
                      ) : (
                        <MapPin className="h-5 w-5" />
                      )}

                    </div>

                    <div>

                      <label
                        htmlFor={`calendar-${target.id}`}
                        className="text-sm font-semibold text-slate-800"
                      >
                        {target.name}
                      </label>

                      <div className="mt-1 flex items-center gap-1.5">

                        <span
                          className={`h-2 w-2 rounded-full ${
                            currentCalendar &&
                            !missingCalendar
                              ? 'bg-green-500'
                              : 'bg-amber-400'
                          }`}
                        />

                        <span className="text-xs text-slate-500">
                          {missingCalendar
                            ? 'Calendario no disponible'
                            : currentCalendar
                              ? 'Calendario asignado'
                              : 'Pendiente de asignar'}
                        </span>

                      </div>

                    </div>

                  </div>

                  <div className="flex items-center gap-3">

                    <select
                      id={`calendar-${target.id}`}
                      value={currentCalendar}
                      disabled={
                        loading ||
                        disconnecting ||
                        savingKey !== null
                      }
                      onChange={(event) =>
                        void updateMapping(
                          target.branchId,
                          event.target.value,
                        )
                      }
                      className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#185f9b] focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70"
                    >

                      <option value="">
                        Sin asignar
                      </option>

                      {missingCalendar && (
                        <option value={currentCalendar}>
                          Calendario no disponible
                        </option>
                      )}

                      {calendars.map((calendar) => {
                        const alreadyAssigned =
                          isCalendarAssigned(
                            calendar.id,
                            target.branchId,
                          );

                        return (
                          <option
                            key={calendar.id}
                            value={calendar.id}
                            disabled={alreadyAssigned}
                          >
                            {calendar.summary}

                            {calendar.primary
                              ? ' (principal)'
                              : ''}

                            {alreadyAssigned
                              ? ` — Asignado a ${assignedBranchName(
                                  calendar.id,
                                )}`
                              : ''}
                          </option>
                        );
                      })}

                    </select>

                    {isSaving && (
                      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#185f9b]" />
                    )}

                  </div>

                </div>
              );
            })}

          </div>

          <div className="flex items-start gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">

            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />

            <p className="text-xs leading-relaxed text-slate-500">
              Cada calendario debe asignarse únicamente
              a una sucursal o servicio. Los cambios se
              guardan automáticamente al seleccionar
              una opción.
            </p>

          </div>

        </section>

      )}

      {/* ADMINISTRAR CALENDARIOS */}

      {connection?.connected && (

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">

          <div className="flex items-start gap-3">

            <CalendarDays className="mt-1 h-6 w-6 shrink-0 text-[#185f9b]" />

            <div>

              <h3 className="font-semibold text-[#0b376d]">
                ¿Necesitas más calendarios?
              </h3>

              <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600">
                Puedes crear calendarios independientes
                desde Google Calendar. Después, regresa
                a esta sección y presiona Actualizar
                para asignarlos.
              </p>

            </div>

          </div>

          <a
            href="https://calendar.google.com/calendar/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0b376d] transition hover:bg-blue-50"
          >
            Abrir Google Calendar
          </a>

        </section>

      )}

    </div>
  );
}
