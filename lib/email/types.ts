import type { ReactElement } from "react";

// ============================================================
// TIPOS GENERALES
// ============================================================

export type EmailLocale = "es" | "en";

export type AppointmentType = "branch" | "home";

// ============================================================
// DATOS DE LA CITA
// ============================================================

export interface AppointmentEmailData {
  patientName: string;
  email: string;
  folio: string;

  appointmentDate: string;
  appointmentTime: string;
  appointmentType: AppointmentType;

  branchName: string;
  branchAddress?: string | null;
  branchPhone?: string | null;

  homeAddress?: string | null;

  appointmentUrl: string;
  baseUrl: string;

  locale: EmailLocale;
}

// ============================================================
// CONTRATO DEL SERVICIO DE CORREO
// ============================================================

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  react: ReactElement;
  idempotencyKey?: string;
}

export interface SendEmailResult {
  success: boolean;
  id?: string;
  error?: string;
}

export type SendEmail = (
  options: SendEmailOptions
) => Promise<SendEmailResult>;