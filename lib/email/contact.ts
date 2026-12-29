import 'server-only';

import { createElement } from 'react';

import AdminContactNotification from '@/emails/contact/AdminContactNotification';
import ContactReceived from '@/emails/contact/ContactReceived';

import { sendEmail } from './resend';

import {
  isContactEmail,
  type ContactFormData,
} from '@/lib/contact/validators';

// ============================================================
// CONFIGURACIÓN
// ============================================================

const CONTACT_EMAIL =
  'contacto@labworkanalisisclinicos.com';

const BASE_URL =
  process.env.APP_URL ||
  'https://labworkanalisisclinicos.com';

// ============================================================
// ASUNTOS DE LOS CORREOS
// ============================================================

const subjects = {
  es: 'Lab-Work | Hemos recibido tu mensaje',
  en: 'Lab-Work | We have received your message',
};

// ============================================================
// NOTIFICACIÓN PARA EL LABORATORIO
// ============================================================

export async function sendAdminContactNotification(
  data: ContactFormData,
) {
  const replyTo = isContactEmail(data.contact)
    ? data.contact
    : undefined;

  return sendEmail({
    to: CONTACT_EMAIL,

    subject: 'Lab-Work | Nuevo mensaje de contacto',

    replyTo,

    react: createElement(AdminContactNotification, {
      name: data.name,
      contact: data.contact,
      subject: data.subject,
      message: data.message,
      baseUrl: BASE_URL,
    }),
  });
}

// ============================================================
// CONFIRMACIÓN PARA EL USUARIO
// ============================================================

export async function sendContactReceived(
  data: ContactFormData,
) {
  // No enviar confirmación si proporcionó un teléfono.

  if (!isContactEmail(data.contact)) {
    return null;
  }

  return sendEmail({
    to: data.contact,

    subject: subjects[data.locale],

    react: createElement(ContactReceived, {
      name: data.name,
      locale: data.locale,
      baseUrl: BASE_URL,
    }),
  });
}

// ============================================================
// PROCESAR MENSAJE DE CONTACTO
// ============================================================

export async function sendContactEmails(
  data: ContactFormData,
  options: {
    sendConfirmation?: boolean;
  } = {},
) {
  // El correo al laboratorio es obligatorio.
  // Si falla, la solicitud no se considera exitosa.

  const notification =
    await sendAdminContactNotification(data);

  let confirmationSent = false;

  // La confirmación solo se habilitará cuando
  // tengamos protección adicional contra bots.

  if (
    options.sendConfirmation === true &&
    isContactEmail(data.contact)
  ) {
    try {
      const confirmation =
        await sendContactReceived(data);

      confirmationSent = Boolean(confirmation);
    } catch {
      console.error(
        '[CONTACT] No fue posible enviar la confirmación.',
      );
    }
  }

  return {
    success: true,
    notificationId: notification.id,
    confirmationSent,
  };
}