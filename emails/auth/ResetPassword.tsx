
import React from 'react';

import {
  Heading,
  Text,
  Section,
  Link,
} from '@react-email/components';

import EmailLayout from '../components/EmailLayout';
import EmailButton from '../components/EmailButton';

// ============================================================
// PROPIEDADES
// ============================================================

export interface ResetPasswordProps {
  patientName: string;
  resetUrl: string;
  expiresInMinutes: number;
  locale?: 'es' | 'en';
  baseUrl?: string;
}

// ============================================================
// TRADUCCIONES
// ============================================================

const translations = {
  es: {
    preview:
      'Restablece tu contraseña de Lab-Work',

    title:
      'Restablece tu contraseña',

    greeting: 'Hola',

    description:
      'Recibimos una solicitud para restablecer la contraseña de tu cuenta en nuestro portal de pacientes.',

    instructions:
      'Para crear una nueva contraseña y recuperar el acceso a tu cuenta, haz clic en el siguiente botón.',

    button:
      'Restablecer contraseña',

    expirationTitle:
      'Seguridad de tu cuenta',

    expiration: (minutes: number) =>
      `Por tu seguridad, este enlace estará disponible durante ${minutes} minutos y solamente podrá utilizarse una vez.`,

    alternative:
      'Si el botón no funciona, copia y pega el siguiente enlace en tu navegador:',

    ignoreTitle:
      '¿No solicitaste este cambio?',

    ignore:
      'Puedes ignorar este correo. Tu contraseña actual permanecerá sin cambios. Por tu seguridad, no compartas este enlace con nadie.',

    farewell:
      'Gracias por confiar en nosotros.',

    team:
      'Equipo Lab-Work',
  },

  en: {
    preview:
      'Reset your Lab-Work password',

    title:
      'Reset your password',

    greeting: 'Hello',

    description:
      'We received a request to reset the password for your patient portal account.',

    instructions:
      'To create a new password and regain access to your account, click the button below.',

    button:
      'Reset password',

    expirationTitle:
      'Account security',

    expiration: (minutes: number) =>
      `For your security, this link will expire in ${minutes} minutes and can only be used once.`,

    alternative:
      'If the button does not work, copy and paste the following link into your browser:',

    ignoreTitle:
      'Did not request this change?',

    ignore:
      'You can safely ignore this email. Your current password will remain unchanged. For your security, do not share this link with anyone.',

    farewell:
      'Thank you for trusting us.',

    team:
      'The Lab-Work Team',
  },
};

// ============================================================
// COMPONENTE PRINCIPAL
// ============================================================

export default function ResetPassword({
  patientName,
  resetUrl,
  expiresInMinutes,
  locale = 'es',
  baseUrl = 'https://labworkanalisisclinicos.com',
}: ResetPasswordProps) {

  const t = translations[locale];

  return (
    <EmailLayout
      preview={t.preview}
      locale={locale}
      baseUrl={baseUrl}
    >

      {/* TÍTULO */}

      <Heading style={heading}>
        {t.title}
      </Heading>

      {/* SALUDO */}

      <Text style={greeting}>
        {t.greeting}, {patientName}:
      </Text>

      {/* DESCRIPCIÓN */}

      <Text style={paragraph}>
        {t.description}
      </Text>

      <Text style={paragraph}>
        {t.instructions}
      </Text>

      {/* BOTÓN DE RECUPERACIÓN */}

      <EmailButton href={resetUrl}>
        {t.button}
      </EmailButton>

      {/* VIGENCIA DEL ENLACE */}

      <Section style={noticeContainer}>

        <Text style={noticeTitle}>
          {t.expirationTitle}
        </Text>

        <Text style={noticeText}>
          {t.expiration(expiresInMinutes)}
        </Text>

      </Section>

      {/* ENLACE ALTERNATIVO */}

      <Text style={alternativeText}>
        {t.alternative}
      </Text>

      <Link
        href={resetUrl}
        style={resetLink}
      >
        {resetUrl}
      </Link>

      {/* AVISO DE SEGURIDAD */}

      <Section style={securityContainer}>

        <Text style={securityTitle}>
          {t.ignoreTitle}
        </Text>

        <Text style={securityText}>
          {t.ignore}
        </Text>

      </Section>

      {/* DESPEDIDA */}

      <Text style={farewell}>
        {t.farewell}
      </Text>

      <Text style={team}>
        {t.team}
      </Text>

    </EmailLayout>
  );
}

// ============================================================
// DATOS DE PRUEBA PARA REACT EMAIL
// ============================================================

ResetPassword.PreviewProps = {

  patientName: 'María García',

  resetUrl:
    'http://localhost:3000/restablecer-contrasena?token=demo-token',

  expiresInMinutes: 30,

  locale: 'es',

  baseUrl: 'http://localhost:3000',

} satisfies ResetPasswordProps;

// ============================================================
// ESTILOS
// ============================================================

const heading = {
  color: '#0b376d',
  fontSize: '26px',
  fontWeight: 700,
  lineHeight: '34px',
  textAlign: 'center' as const,
  margin: '0 0 24px',
};

const greeting = {
  color: '#0b376d',
  fontSize: '15px',
  fontWeight: 600,
  lineHeight: '22px',
  margin: '0 0 12px',
};

const paragraph = {
  color: '#475569',
  fontSize: '14px',
  lineHeight: '24px',
  margin: '0 0 20px',
};

const noticeContainer = {
  backgroundColor: '#f4fbea',
  borderLeft: '4px solid #7acb3b',
  padding: '16px',
  borderRadius: '6px',
  margin: '24px 0',
};

const noticeTitle = {
  color: '#3d6621',
  fontSize: '14px',
  fontWeight: 700,
  margin: '0 0 6px',
};

const noticeText = {
  color: '#3d6621',
  fontSize: '13px',
  lineHeight: '21px',
  margin: '0',
};

const alternativeText = {
  color: '#64748b',
  fontSize: '12px',
  lineHeight: '20px',
  margin: '20px 0 8px',
};

const resetLink = {
  color: '#185f9b',
  fontSize: '12px',
  lineHeight: '20px',
  textDecoration: 'underline',
  wordBreak: 'break-all' as const,
};

const securityContainer = {
  backgroundColor: '#f1f5f9',
  borderLeft: '4px solid #94a3b8',
  padding: '16px',
  borderRadius: '6px',
  margin: '24px 0',
};

const securityTitle = {
  color: '#334155',
  fontSize: '13px',
  fontWeight: 700,
  lineHeight: '20px',
  margin: '0 0 6px',
};

const securityText = {
  color: '#64748b',
  fontSize: '12px',
  lineHeight: '20px',
  margin: '0',
};

const farewell = {
  color: '#475569',
  fontSize: '14px',
  lineHeight: '22px',
  margin: '24px 0 5px',
};

const team = {
  color: '#0b376d',
  fontSize: '14px',
  fontWeight: 700,
  lineHeight: '22px',
  margin: '0',
};
