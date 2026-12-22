import React from 'react';
import { config } from 'dotenv';
import { Resend } from 'resend';
import VerifyAccount from '../emails/auth/VerifyAccount';

config({ path: '.env.local' });

async function main() {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;
  const recipient = process.argv[2];

  if (!apiKey || !fromEmail) {
    throw new Error('Faltan las variables de Resend.');
  }

  if (!recipient) {
    throw new Error('Indica un correo destinatario.');
  }

  const resend = new Resend(apiKey);

  const { data, error } = await resend.emails.send({
    from: `LabWork <${fromEmail}>`,
    to: recipient,
    replyTo: 'contacto@labworkanalisisclinicos.com',
    subject: 'Lab-Work | Prueba de verificación de correo',
    react: (
      <VerifyAccount
        patientName="Paciente de prueba"
        verificationUrl="http://localhost:3000/verificar-correo?token=demo-token"
        expiresInHours={24}
        locale="es"
        baseUrl="https://labworkanalisisclinicos.com"
      />
    ),
  });

  if (error) {
    console.error('Error de Resend:', error);
    process.exitCode = 1;
    return;
  }

  console.log('Correo enviado correctamente.');
  console.log('ID del correo:', data?.id);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});