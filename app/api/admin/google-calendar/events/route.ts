
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { apiError, handleApiError } from '@/lib/api';
import { requireUser } from '@/lib/auth/guard';
import { getDb } from '@/lib/db';

import {
  branches,
  googleCalendarMappings,
} from '@/lib/db/schema';

import {
  listGoogleCalendarEvents,
  GoogleCalendarApiError,
} from '@/lib/google-calendar/client';

import {
  getGoogleCalendarAccessToken,
  GoogleCalendarNotConnectedError,
} from '@/lib/google-calendar/connection';

export const dynamic = 'force-dynamic';

const querySchema = z.object({
  start: z.string().datetime({ offset: true }),
  end: z.string().datetime({ offset: true }),
  branchId: z.union([
    z.literal('all'),
    z.literal('home'),
    z.string().uuid(),
  ]).default('all'),
});

export async function GET(request: Request) {
  try {
    // Validar permisos del administrador
    const access = await requireUser(['admin']);

    if (access.response) {
      return access.response;
    }

    // Validar parámetros de consulta
    const url = new URL(request.url);

    const parsed = querySchema.safeParse({
      start: url.searchParams.get('start'),
      end: url.searchParams.get('end'),
      branchId: url.searchParams.get('branchId') ?? 'all',
    });

    if (!parsed.success) {
      return apiError(
        'Los parámetros del calendario no son válidos.',
        422,
      );
    }

    const { start, end, branchId } = parsed.data;

    const startDate = new Date(start);
    const endDate = new Date(end);

    const range = endDate.getTime() - startDate.getTime();

    const maxRange = 62 * 24 * 60 * 60 * 1000;

    if (range <= 0 || range > maxRange) {
      return apiError(
        'El rango de fechas no es válido.',
        422,
      );
    }

    // Obtener calendarios asignados
    const mappings = await getDb()
      .select({
        key: googleCalendarMappings.key,
        branchId: googleCalendarMappings.branchId,
        branchName: branches.name,
        calendarId: googleCalendarMappings.calendarId,
        calendarName: googleCalendarMappings.calendarName,
      })
      .from(googleCalendarMappings)
      .leftJoin(
        branches,
        eq(googleCalendarMappings.branchId, branches.id),
      );

    // Filtrar por sucursal
    const selectedMappings = mappings.filter((mapping) => {
      if (branchId === 'all') return true;

      if (branchId === 'home') {
        return mapping.branchId === null;
      }

      return mapping.branchId === branchId;
    });

    if (!selectedMappings.length) {
      return NextResponse.json(
        { data: [] },
        {
          headers: {
            'Cache-Control': 'private, no-store',
          },
        },
      );
    }

    // Obtener token de acceso de Google
    const { accessToken } =
      await getGoogleCalendarAccessToken();

    // Consultar eventos de cada calendario
    const calendarEvents = await Promise.all(
      selectedMappings.map(async (mapping) => {
        const events = await listGoogleCalendarEvents(
          accessToken,
          mapping.calendarId,
          startDate.toISOString(),
          endDate.toISOString(),
        );

        return events
          .filter(
            (event) =>
              event.status !== 'cancelled' &&
              Boolean(event.start?.dateTime ?? event.start?.date),
          )
          .map((event) => ({
            id: `${mapping.calendarId}:${event.id}`,

            title: event.summary || 'Evento sin título',

            start:
              event.start?.dateTime ??
              event.start?.date,

            end:
              event.end?.dateTime ??
              event.end?.date,

            allDay: Boolean(event.start?.date),

            extendedProps: {
              googleEventId: event.id,
              branchId: mapping.branchId,
              branchName:
                mapping.branchName ??
                'Tomas a domicilio',
              calendarName: mapping.calendarName,
              htmlLink: event.htmlLink ?? null,
            },
          }));
      }),
    );

    return NextResponse.json(
      {
        data: calendarEvents.flat(),
      },
      {
        headers: {
          'Cache-Control': 'private, no-store',
        },
      },
    );
  } catch (error) {
    if (error instanceof GoogleCalendarNotConnectedError) {
      return apiError(error.message, 409);
    }

    if (error instanceof GoogleCalendarApiError) {
      if (error.status === 401 || error.status === 403) {
        return apiError(
          'No fue posible acceder al calendario. Revisa la conexión y los permisos de Google.',
          409,
        );
      }
    }

    return handleApiError(error);
  }
}
