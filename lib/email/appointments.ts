import { createElement } from "react";

import AppointmentRequested from "../../emails/appointments/AppointmentRequested";
import AppointmentConfirmed from "../../emails/appointments/AppointmentConfirmed";
import AppointmentCancelled from "../../emails/appointments/AppointmentCancelled";
import AdminNewAppointment from "../../emails/appointments/AdminNewAppointment";

import type {
  AppointmentEmailData,
  SendEmailOptions,
  SendEmailResult,
  SendEmail,
} from "./types";

import { normalizeEmailLocale } from "./formatters";

// ============================================================
// ASUNTOS DE LOS CORREOS
// ============================================================

const subjects = {
  es: {
    requested: "Solicitud de cita recibida",
    confirmed: "Tu cita ha sido confirmada",
    cancelled: "Tu cita ha sido cancelada",
  },

  en: {
    requested: "Appointment request received",
    confirmed: "Your appointment has been confirmed",
    cancelled: "Your appointment has been cancelled",
  },
};

// ============================================================
// PROPIEDADES COMUNES DE LAS PLANTILLAS
// ============================================================

function getAppointmentProps(data: AppointmentEmailData) {
  return {
    patientName: data.patientName,
    folio: data.folio,

    appointmentDate: data.appointmentDate,
    appointmentTime: data.appointmentTime,
    appointmentType: data.appointmentType,

    branchName: data.branchName,
    branchAddress: data.branchAddress,
    branchPhone: data.branchPhone,

    homeAddress: data.homeAddress,

    appointmentUrl: data.appointmentUrl,
    baseUrl: data.baseUrl,

    locale: normalizeEmailLocale(data.locale),
  };
}

// ============================================================
// PREPARAR SOLICITUD DE CITA
// ============================================================

export function prepareAppointmentRequested(
  data: AppointmentEmailData
): SendEmailOptions {
  const props = getAppointmentProps(data);

  return {
    to: data.email,

    subject: `Lab-Work | ${subjects[props.locale].requested} - ${data.folio}`,

    idempotencyKey: `appointment-requested/${data.folio}`,

    react: createElement(
      AppointmentRequested,
      props
    ),
  };
}

// ============================================================
// PREPARAR CONFIRMACIÓN DE CITA
// ============================================================

export function prepareAppointmentConfirmed(
  data: AppointmentEmailData,
  eventId: string
): SendEmailOptions {
  const props = getAppointmentProps(data);

  return {
    to: data.email,

    subject: `Lab-Work | ${subjects[props.locale].confirmed} - ${data.folio}`,

    idempotencyKey: `appointment-confirmed/${data.folio}/${eventId}`,

    react: createElement(
      AppointmentConfirmed,
      props
    ),
  };
}

// ============================================================
// PREPARAR CANCELACIÓN DE CITA
// ============================================================

export function prepareAppointmentCancelled(
  data: AppointmentEmailData,
  eventId: string
): SendEmailOptions {
  const props = getAppointmentProps(data);

  return {
    to: data.email,

    subject: `Lab-Work | ${subjects[props.locale].cancelled} - ${data.folio}`,

    idempotencyKey: `appointment-cancelled/${data.folio}/${eventId}`,

    react: createElement(
      AppointmentCancelled,
      props
    ),
  };
}

// ============================================================
// FUNCIÓN GENERAL DE ENVÍO
// ============================================================

async function sendAppointmentEmail(
  data: AppointmentEmailData,
  prepare: () => SendEmailOptions,
  sendEmail: SendEmail
): Promise<SendEmailResult> {
  try {
    if (!data.email?.trim()) {
      return {
        success: false,
        error: "El paciente no tiene un correo electrónico registrado.",
      };
    }

    const emailOptions = prepare();

    return await sendEmail(emailOptions);

  } catch {
    console.error(
      "[EMAIL] No fue posible enviar la notificación de cita."
    );

    return {
      success: false,
      error: "No fue posible enviar la notificación.",
    };
  }
}

// ============================================================
// ENVIAR SOLICITUD DE CITA
// ============================================================

export async function sendAppointmentRequested(
  data: AppointmentEmailData,
  sendEmail: SendEmail
): Promise<SendEmailResult> {
  return sendAppointmentEmail(
    data,
    () => prepareAppointmentRequested(data),
    sendEmail
  );
}

// ============================================================
// ENVIAR CONFIRMACIÓN DE CITA
// ============================================================

export async function sendAppointmentConfirmed(
  data: AppointmentEmailData,
  eventId: string,
  sendEmail: SendEmail
): Promise<SendEmailResult> {
  return sendAppointmentEmail(
    data,
    () => prepareAppointmentConfirmed(data, eventId),
    sendEmail
  );
}

// ============================================================
// ENVIAR CANCELACIÓN DE CITA
// ============================================================

export async function sendAppointmentCancelled(
  data: AppointmentEmailData,
  eventId: string,
  sendEmail: SendEmail
): Promise<SendEmailResult> {
  return sendAppointmentEmail(
    data,
    () => prepareAppointmentCancelled(data, eventId),
    sendEmail
  );
}
// ============================================================
// PREPARAR NOTIFICACIÓN DE NUEVA CITA PARA ADMINISTRADOR
// ============================================================

export function prepareAdminNewAppointment(
  data: {
    folio: string;
    appointmentDate: string;
    appointmentTime: string;
    appointmentType: AppointmentEmailData["appointmentType"];
    branchName: string;
    baseUrl: string;
    adminUrl: string;
  },
  adminEmail: string
): SendEmailOptions {
  return {
    to: adminEmail,

    subject: `Lab-Work | Nueva solicitud de cita - ${data.folio}`,

    idempotencyKey: `admin-new-appointment/${data.folio}`,

    react: createElement(AdminNewAppointment, {
      folio: data.folio,
      appointmentDate: data.appointmentDate,
      appointmentTime: data.appointmentTime,
      appointmentType: data.appointmentType,
      branchName: data.branchName,
      adminUrl: data.adminUrl,
      baseUrl: data.baseUrl,
    }),
  };
}