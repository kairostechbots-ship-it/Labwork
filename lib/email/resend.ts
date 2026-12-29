import 'server-only';

import { Resend } from 'resend';
import type { ReactElement } from 'react';

let resendClient: Resend | undefined;

function getResend() {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error('RESEND_API_KEY no está configurada.');
  }

  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }

  return resendClient;
}

type SendEmailOptions = {
  to: string;
  subject: string;
  react: ReactElement;
  replyTo?: string;
};

export async function sendEmail({
  to,
  subject,
  react,
  replyTo,
}: SendEmailOptions) {
  const fromEmail = process.env.RESEND_FROM_EMAIL;
  const fromName = process.env.RESEND_FROM_NAME || 'LabWork';

  const finalReplyTo =
    replyTo || process.env.RESEND_REPLY_TO;

  if (!fromEmail) {
    throw new Error('RESEND_FROM_EMAIL no está configurada.');
  }

  const resend = getResend();

  const { data, error } = await resend.emails.send({
    from: `${fromName} <${fromEmail}>`,
    to,
    subject,
    react,
    ...(finalReplyTo ? { replyTo: finalReplyTo } : {}),
  });

  if (error || !data) {
    console.error('Error de envío con Resend:', error?.name);

    throw new Error('No fue posible enviar el correo electrónico.');
  }

  return {
    id: data.id,
  };
}