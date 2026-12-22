export type ResultStatus =
  | 'uploading'
  | 'draft'
  | 'published'
  | 'revoked';

export interface ResultBranch {
  id: string;
  name: string;
  isActive: boolean;
}

export interface ResultPatient {
  id: string;
  name: string;
  email: string;
  birthDate: string;
  isActive: boolean;
}

export interface PatientResult {
  id: string;
  title: string;
  externalFolio: string;
  resultDate: string;
  branchId: string;
  appointmentId: string | null;
  sizeBytes: number;
  publishedAt: string | null;
}

export interface AdminResult extends PatientResult {
  patientId: string | null;
  status: ResultStatus;
  version: number;
  uploadedBy: string | null;
  publishedBy: string | null;
  revokedBy: string | null;
  createdAt: string;
  updatedAt: string;
  revokedAt: string | null;
  revocationReason: string | null;
}

export interface AdminResultDetail extends AdminResult {
  patient: ResultPatient | null;
}

export interface ResultPagination {
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface PaginatedResults<T> {
  data: T[];
  pagination: ResultPagination;
}

export interface ApiResponse<T> {
  data: T;
}

export interface ApiErrorResponse {
  error: {
    message: string;
    details?: unknown;
  };
}

export interface ResultFilters {
  branchId?: string;
  patientId?: string;
  externalFolio?: string;
  status?: ResultStatus;
  limit?: number;
  offset?: number;
}

export interface PatientLookupInput {
  branchId: string;
  email: string;
  birthDate: string;
}

export interface ResultUploadInput {
  id: string;
  branchId: string;
  title: string;
  externalFolio: string;
  resultDate: string;
  file: File;
  patientId?: string;
  appointmentId?: string;
}

export type ResultUpdateInput =
  | {
      action: 'link';
      version: number;
      patientId: string | null;
      appointmentId: string | null;
    }
  | {
      action: 'publish';
      version: number;
    }
  | {
      action: 'revoke';
      version: number;
      reason: string;
    };

export const MAX_RESULT_FILE_SIZE = 4 * 1024 * 1024;

export const RESULT_STATUS_LABELS: Record<ResultStatus, string> = {
  uploading: 'Carga pendiente',
  draft: 'Borrador',
  published: 'Publicado',
  revoked: 'Revocado',
};