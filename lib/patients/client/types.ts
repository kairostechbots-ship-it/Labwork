import type {
  PaginatedResults,
} from '@/lib/results/client/types';

/* ============================================================
   PACIENTE ADMINISTRATIVO
============================================================ */

export interface AdminPatient {
  id: string;
  name: string;
  email: string;
  birthDate: string | null;
  isActive: boolean;
  createdAt: string;
}

/* ============================================================
   ESTADOS DEL PACIENTE
============================================================ */

export type PatientStatus = 'active' | 'inactive';

/* ============================================================
   FILTROS DE BÚSQUEDA
============================================================ */

export interface PatientFilters {
  search?: string;
  status?: PatientStatus;
  limit?: number;
  offset?: number;
}

/* ============================================================
   RESPUESTA PAGINADA
============================================================ */

export type PatientsResponse =
  PaginatedResults<AdminPatient>;

/* ============================================================
   ETIQUETAS DE ESTADOS
============================================================ */

export const PATIENT_STATUS_LABELS: Record<
  PatientStatus,
  string
> = {
  active: 'Activo',
  inactive: 'Inactivo',
};

/* ============================================================
   CONFIGURACIÓN
============================================================ */

export const PATIENTS_PAGE_SIZE = 25;