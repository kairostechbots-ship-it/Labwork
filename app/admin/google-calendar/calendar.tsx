
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import luxonPlugin from '@fullcalendar/luxon3';
import esLocale from '@fullcalendar/core/locales/es';

import type {
  EventClickArg,
  EventInput,
  EventSourceFuncArg,
} from '@fullcalendar/core';

import {
  CalendarDays,
  RefreshCw,
  MapPin,
  Clock,
  ExternalLink,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';

type Branch = {
  id: string;
  name: string;
};

type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end?: string;
  allDay: boolean;
  extendedProps: {
    googleEventId: string;
    branchId: string | null;
    branchName: string;
    calendarName: string;
    htmlLink?: string;
  };
};

const COLORS = [
  '#2563eb',
  '#16a34a',
  '#9333ea',
  '#ea580c',
  '#0891b2',
  '#db2777',
  '#64748b',
];

const TIME_ZONE = 'America/Mexico_City';

function branchColor(branchId: string | null) {
  if (!branchId) return '#0891b2';

  let hash = 0;

  for (const char of branchId) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }

  return COLORS[hash % COLORS.length];
}

function formatDate(value?: string, allDay = false) {
  if (!value) return 'Sin especificar';

  if (allDay) {
    return new Intl.DateTimeFormat('es-MX', {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(new Date(value));
  }

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: TIME_ZONE,
  }).format(new Date(value));
}

function safeGoogleLink(value?: string) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (
      url.protocol === 'https:' &&
      ['www.google.com', 'calendar.google.com'].includes(url.hostname)
    ) {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export default function GoogleCalendar() {
  const calendarRef = useRef<FullCalendar>(null);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [branchError, setBranchError] = useState<string | null>(null);

  const [selectedEvent, setSelectedEvent] =
    useState<CalendarEvent | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBranches() {
      try {
        const response = await fetch('/api/admin/branches', {
          cache: 'no-store',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('No se pudieron cargar las sucursales.');
        }

        const body = await response.json();

        setBranches(body.data ?? []);
      } catch (error) {
        if (!controller.signal.aborted) {
          setBranchError(
            error instanceof Error
              ? error.message
              : 'No se pudieron cargar las sucursales.',
          );
        }
      }
    }

    void loadBranches();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedEvent) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSelectedEvent(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedEvent]);

  const loadEvents = useCallback(
    async (info: EventSourceFuncArg): Promise<EventInput[]> => {
      setError(null);

      try {
        const query = new URLSearchParams({
          start: info.start.toISOString(),
          end: info.end.toISOString(),
          branchId,
        });

        const response = await fetch(
          `/api/admin/google-calendar/events?${query}`,
          { cache: 'no-store' },
        );

        const body = await response.json();

        if (!response.ok) {
          throw new Error(
            body.error?.message ??
              'No se pudieron consultar los eventos.',
          );
        }

        const events: CalendarEvent[] = body.data ?? [];

        return events.map((event) => ({
          ...event,
          backgroundColor: branchColor(
            event.extendedProps.branchId,
          ),
          borderColor: branchColor(
            event.extendedProps.branchId,
          ),
          textColor: '#ffffff',
        }));
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'No se pudo cargar el calendario.';

        setError(message);

        throw new Error(message);
      }
    },
    [branchId],
  );

  function handleEventClick(info: EventClickArg) {
    info.jsEvent.preventDefault();

    setSelectedEvent({
      id: info.event.id,
      title: info.event.title,
      start: info.event.startStr,
      end: info.event.endStr || undefined,
      allDay: info.event.allDay,
      extendedProps:
        info.event.extendedProps as CalendarEvent['extendedProps'],
    });
  }

  function refreshCalendar() {
    calendarRef.current?.getApi().refetchEvents();
  }

  const googleLink = safeGoogleLink(
    selectedEvent?.extendedProps.htmlLink,
  );

  return (
    <div className="space-y-5">

      {/* FILTROS */}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">

          <div className="w-full sm:w-auto">
            <label
              htmlFor="calendar-branch"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Filtrar por sucursal
            </label>

            <select
              id="calendar-branch"
              value={branchId}
              onChange={(event) =>
                setBranchId(event.target.value)
              }
              className="w-full min-w-60 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-[#185f9b]"
            >
              <option value="all">
                Todas las sucursales
              </option>

              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}

              <option value="home">
                Tomas a domicilio
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={refreshCalendar}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading ? 'animate-spin' : ''
              }`}
            />

            Actualizar calendario
          </button>

        </div>
      </section>

      {/* ERRORES */}

      {(error || branchError) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

          <div>
            <p className="font-semibold">
              No se pudo completar la consulta
            </p>

            {error && <p className="mt-1">{error}</p>}

            {branchError && (
              <p className="mt-1">{branchError}</p>
            )}
          </div>
        </div>
      )}

      {/* CALENDARIO */}

      <section
        className="labwork-calendar relative min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        aria-busy={loading}
      >

        {loading && (
          <div className="mb-4 flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Consultando Google Calendar...
          </div>
        )}

        <FullCalendar
          ref={calendarRef}
          plugins={[
            dayGridPlugin,
            timeGridPlugin,
            listPlugin,
            luxonPlugin,
          ]}
          locale={esLocale}
          timeZone={TIME_ZONE}
          initialView="dayGridMonth"
          firstDay={1}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right:
              'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
          }}
          buttonText={{
            today: 'Hoy',
            month: 'Mes',
            week: 'Semana',
            day: 'Día',
            list: 'Lista',
          }}
          events={loadEvents}
          eventClick={handleEventClick}
          loading={setLoading}
          editable={false}
          selectable={false}
          nowIndicator
          dayMaxEvents={3}
          eventDisplay="block"
          displayEventTime
          displayEventEnd={false}
          height="auto"
          slotMinTime="00:00:00"
          slotMaxTime="24:00:00"
          scrollTime="07:00:00"
          slotDuration="00:30:00"
          allDayText="Todo el día"
          noEventsText="No hay eventos programados"
          eventTimeFormat={{
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }}
        />

      </section>

      {/* LEYENDA */}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
          Sucursales
        </p>

        <div className="flex flex-wrap gap-x-6 gap-y-3">

          {branches.map((branch) => (
            <div
              key={branch.id}
              className="flex items-center gap-2 text-sm text-slate-600"
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{
                  backgroundColor: branchColor(branch.id),
                }}
              />

              {branch.name}
            </div>
          ))}

          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span
              className="h-3 w-3 rounded-full"
              style={{
                backgroundColor: branchColor(null),
              }}
            />

            Tomas a domicilio
          </div>

        </div>
      </section>

      {/* DETALLES DEL EVENTO */}

      {selectedEvent && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          onClick={() => setSelectedEvent(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-event-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="mb-5 flex items-start justify-between gap-4">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-blue-50 p-3 text-[#0b376d]">
                  <CalendarDays className="h-6 w-6" />
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Evento programado
                  </p>

                  <h2
                    id="calendar-event-title"
                    className="mt-1 break-words text-xl font-bold text-[#0b376d]"
                  >
                    {selectedEvent.title}
                  </h2>
                </div>

              </div>

              <button
                type="button"
                autoFocus
                aria-label="Cerrar detalles"
                onClick={() => setSelectedEvent(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>

            </div>

            <div className="space-y-4 rounded-xl bg-slate-50 p-4">

              <div className="flex items-start gap-3">
                <MapPin className="mt-1 h-5 w-5 text-slate-400" />

                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Sucursal
                  </p>

                  <p className="text-sm font-medium text-slate-800">
                    {selectedEvent.extendedProps.branchName ??
                      'Tomas a domicilio'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-1 h-5 w-5 text-slate-400" />

                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Inicio
                  </p>

                  <p className="text-sm text-slate-800">
                    {formatDate(
                      selectedEvent.start,
                      selectedEvent.allDay,
                    )}
                  </p>

                  {selectedEvent.end && !selectedEvent.allDay && (
                    <>
                      <p className="mt-3 text-xs font-semibold text-slate-500">
                        Finalización
                      </p>

                      <p className="text-sm text-slate-800">
                        {formatDate(selectedEvent.end)}
                      </p>
                    </>
                  )}

                  {selectedEvent.allDay && (
                    <p className="mt-1 text-xs text-slate-500">
                      Evento de día completo
                    </p>
                  )}
                </div>
              </div>

            </div>

            {googleLink && (
              <a
                href={googleLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b376d] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#185f9b]"
              >
                Abrir en Google Calendar
                <ExternalLink className="h-4 w-4" />
              </a>
            )}

          </section>
        </div>
      )}

      {/* ESTILOS DEL CALENDARIO */}

      <style jsx global>{`
        .labwork-calendar {
          --fc-border-color: #e2e8f0;
          --fc-page-bg-color: #ffffff;
          --fc-neutral-bg-color: #f8fafc;
          --fc-today-bg-color: #eff6ff;
          --fc-button-bg-color: #ffffff;
          --fc-button-border-color: #e2e8f0;
          --fc-button-text-color: #475569;
          --fc-button-hover-bg-color: #f1f5f9;
          --fc-button-hover-border-color: #cbd5e1;
          --fc-button-active-bg-color: #0b376d;
          --fc-button-active-border-color: #0b376d;
        }

        .labwork-calendar .fc-toolbar-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: #0b376d;
          text-transform: capitalize;
        }

        .labwork-calendar .fc-button {
          font-size: 0.8rem;
          font-weight: 600;
          padding: 0.6rem 0.85rem;
          box-shadow: none !important;
        }

        .labwork-calendar .fc-button-active {
          color: white !important;
        }

        .labwork-calendar .fc-col-header-cell {
          background: #f8fafc;
        }

        .labwork-calendar .fc-col-header-cell-cushion {
          padding: 12px 4px;
          color: #64748b;
          font-size: 0.8rem;
          font-weight: 600;
          text-transform: capitalize;
        }

        .labwork-calendar .fc-daygrid-day-number {
          padding: 8px 10px;
          color: #475569;
          font-size: 0.85rem;
          font-weight: 500;
        }

        .labwork-calendar .fc-event {
          cursor: pointer;
          border-radius: 5px;
          padding: 3px 5px;
          font-size: 0.75rem;
        }

        .labwork-calendar .fc-daygrid-day {
          min-height: 100px;
        }

        .labwork-calendar .fc-list-day-cushion {
          background: #f8fafc;
        }

        .labwork-calendar .fc-scrollgrid {
          border-radius: 10px;
          overflow: hidden;
        }

        @media (max-width: 768px) {
          .labwork-calendar .fc-header-toolbar {
            flex-direction: column;
            gap: 12px;
          }

          .labwork-calendar .fc-toolbar-title {
            font-size: 1.1rem;
          }

          .labwork-calendar .fc-button {
            padding: 0.5rem 0.65rem;
            font-size: 0.75rem;
          }
        }
      `}</style>

    </div>
  );
}
