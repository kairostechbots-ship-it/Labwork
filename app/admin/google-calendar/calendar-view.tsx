
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

import {
  CalendarDays,
  Settings2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Link2,
  RefreshCw,
} from 'lucide-react';

import GoogleCalendar from './calendar';
import GoogleCalendarSettings from './settings';

type Connection = {
  connected: boolean;
  googleEmail: string | null;
  connectedAt: string | null;
  mappingCount: number;
};

type Tab = 'calendar' | 'settings';

export default function GoogleCalendarView() {
  const [activeTab, setActiveTab] =
    useState<Tab>('calendar');

  const [connection, setConnection] =
    useState<Connection | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConnection = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        '/api/admin/google-calendar',
        { cache: 'no-store' },
      );

      const body = await response.json();

      if (!response.ok) {
        throw new Error(
          body.error?.message ??
            'No se pudo consultar la conexión.',
        );
      }

      setConnection(body.data);
    } catch (error) {
      setConnection(null);

      setError(
        error instanceof Error
          ? error.message
          : 'No se pudo consultar la conexión.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConnection();
  }, [loadConnection]);

  function changeTab(tab: Tab) {
    setActiveTab(tab);

    if (tab === 'calendar') {
      void loadConnection();
    }
  }

  return (
    <main className="min-h-screen bg-[#f6f8fb] px-4 py-6 sm:px-6 lg:px-8">

      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* ENCABEZADO */}

        <header className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-4">

            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0b376d] text-white shadow-sm">
              <CalendarDays className="h-7 w-7" />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#185f9b]">
                Administración
              </p>

              <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                Google Calendar
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Consulta los eventos y citas de tus sucursales.
              </p>
            </div>

          </div>

          <Link
            href="/admin/citas"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a citas
          </Link>

        </header>

        {/* ESTADO DE CONEXIÓN */}

        {activeTab === 'calendar' && (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

            <div className="flex items-center gap-3">

              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              ) : connection?.connected ? (
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              ) : (
                <AlertCircle className="h-6 w-6 text-amber-500" />
              )}

              <div>
                <p className="text-sm font-bold text-slate-800">
                  {loading
                    ? 'Verificando conexión...'
                    : error
                      ? 'No se pudo verificar la conexión'
                      : connection?.connected
                        ? 'Cuenta de Google conectada'
                        : 'Google Calendar no conectado'}
                </p>

                <p className="text-xs text-slate-500">
                  {loading
                    ? 'Consultando configuración'
                    : connection?.connected
                      ? connection.googleEmail
                      : error
                        ? 'Intenta consultar nuevamente.'
                        : 'Conecta la cuenta institucional.'}
                </p>
              </div>

            </div>

            {connection?.connected && !loading && (
              <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                {connection.mappingCount} calendarios asignados
              </div>
            )}

          </section>
        )}

        {/* PESTAÑAS */}

        <nav
          aria-label="Secciones de Google Calendar"
          className="flex gap-6 border-b border-slate-200"
        >

          <button
            type="button"
            onClick={() => changeTab('calendar')}
            aria-pressed={activeTab === 'calendar'}
            className={`flex items-center gap-2 border-b-2 px-2 pb-3 text-sm font-semibold transition ${
              activeTab === 'calendar'
                ? 'border-[#185f9b] text-[#0b376d]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            Calendario
          </button>

          <button
            type="button"
            onClick={() => changeTab('settings')}
            aria-pressed={activeTab === 'settings'}
            className={`flex items-center gap-2 border-b-2 px-2 pb-3 text-sm font-semibold transition ${
              activeTab === 'settings'
                ? 'border-[#185f9b] text-[#0b376d]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Settings2 className="h-4 w-4" />
            Configuración
          </button>

        </nav>

        {/* CONTENIDO */}

        {activeTab === 'settings' ? (
          <GoogleCalendarSettings />
        ) : loading ? (
          <div className="flex min-h-80 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#185f9b]" />

              <p className="mt-3 text-sm text-slate-500">
                Cargando calendario...
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white p-10 text-center">

            <AlertCircle className="mx-auto h-9 w-9 text-red-500" />

            <h2 className="mt-4 font-bold text-slate-800">
              No se pudo cargar la conexión
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {error}
            </p>

            <button
              type="button"
              onClick={() => void loadConnection()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0b376d] px-5 py-3 text-sm font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" />
              Reintentar
            </button>

          </div>
        ) : !connection?.connected ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 text-[#0b376d]">
              <CalendarDays className="h-10 w-10" />
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-800">
              Conecta tu Google Calendar
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              Vincula la cuenta institucional para consultar
              los eventos y organizar las citas de las
              sucursales desde LabWork.
            </p>

            <a
              href="/api/admin/google-calendar/connect"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0b376d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#185f9b]"
            >
              <Link2 className="h-4 w-4" />
              Conectar Google Calendar
            </a>

          </div>
        ) : connection.mappingCount === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">

            <Settings2 className="mx-auto h-10 w-10 text-[#185f9b]" />

            <h2 className="mt-4 text-xl font-bold text-slate-800">
              Asigna tus calendarios
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Selecciona un calendario para cada sucursal
              que quieras consultar.
            </p>

            <button
              type="button"
              onClick={() => changeTab('settings')}
              className="mt-6 rounded-xl bg-[#0b376d] px-5 py-3 text-sm font-semibold text-white"
            >
              Configurar calendarios
            </button>

          </div>
        ) : (
          <GoogleCalendar />
        )}

      </div>

    </main>
  );
}
