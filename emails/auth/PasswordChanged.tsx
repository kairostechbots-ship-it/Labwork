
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

export interface PasswordChangedProps {
  patientName: string;
  loginUrl: string;
  locale?: 'es' | 'en';
  baseUrl?: string;
}

// ============================================================
// TRADUCCIONES
// ============================================================

const translations = {
  es: {
    preview:
      'Tu contraseña de Lab-Work ha sido actualizada',

    title:
      'Contraseña actualizada',

    greeting: 'Hola',

    description:
      'Te informamos que la contraseña de tu cuenta en el portal de pacientes de Lab-Work ha sido actualizada correctamente.',

    securityTitle:
      'Tu cuenta está protegida',

    securityDescription:
      'Como medida de seguridad, tus sesiones anteriores han sido revocadas. Para acceder nuevamente, utiliza tu nueva contraseña.',

    button:
      'Iniciar sesión',

    warningTitle:
      '¿No reconoces este cambio?',

    warning:
      'Si no realizaste este cambio, comunícate inmediatamente con nuestro equipo para recibir asistencia y proteger tu cuenta.',

    contact:
      'Contactar a Lab-Work',

    farewell:
      'Gracias por confiar en nosotros.',

    team:
      'Equipo Lab-Work',
  },

  en: {
    preview:
      'Your Lab-Work password has been updated',

    title:
      'Password updated',

    greeting: 'Hello',

    description:
      'We are writing to inform you that your Lab-Work patient portal password has been successfully updated.',

    securityTitle:
      'Your account is protected',

    securityDescription:
      'As a security measure, your previous sessions have been revoked. Please use your new password to sign in again.',

    button:
      'Sign in',

    warningTitle:
      'Do not recognize this change?',

    warning:
      'If you did not make this change, please contact our team immediately for assistance in securing your account.',

    contact:
      'Contact Lab-Work',

    farewell:
      'Thank you for trusting us.',

    team:
      'The Lab-Work Team',
  },
};

// ============================================================
// COMPONENTE PRINCIPAL
// ============================================================

export default function PasswordChanged({
  patientName,
  loginUrl,
  locale = 'es',
  baseUrl = 'https://labworkanalisisclinicos.com',
}: PasswordChangedProps) {

  const t = translations[locale];

  const contactUrl = new URL(
    '/contacto',
    baseUrl,
  ).toString();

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

      {/* CONFIRMACIÓN */}

      <Text style={paragraph}>
        {t.description}
      </Text>

      {/* SEGURIDAD */}

      <Section style={noticeContainer}>

        <Text style={noticeTitle}>
          {t.securityTitle}
        </Text>

        <Text style={noticeText}>
          {t.securityDescription}
        </Text>

      </Section>

      {/* INICIAR SESIÓN */}

      <EmailButton href={loginUrl}>
        {t.button}
      </EmailButton>

      {/* CAMBIO NO RECONOCIDO */}

      <Section style={warningContainer}>

        <Text style={warningTitle}>
          {t.warningTitle}
        </Text>

        <Text style={warningText}>
          {t.warning}
        </Text>

        <Link
          href={contactUrl}
          style={contactLink}
        >
          {t.contact}
        </Link>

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

PasswordChanged.PreviewProps = {

  patientName: 'María García',

  loginUrl:
    'http://localhost:3000/iniciar-sesion',

  locale: 'es',

  baseUrl: 'http://localhost:3000',

} satisfies PasswordChangedProps;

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

const warningContainer = {
  backgroundColor: '#fff7ed',
  borderLeft: '4px solid #f59e0b',
  padding: '16px',
  borderRadius: '6px',
  margin: '24px 0',
};

const warningTitle = {
  color: '#92400e',
  fontSize: '14px',
  fontWeight: 700,
  margin: '0 0 8px',
};

const warningText = {
  color: '#92400e',
  fontSize: '13px',
  lineHeight: '21px',
  margin: '0 0 12px',
};

const contactLink = {
  color: '#0b376d',
  fontSize: '13px',
  fontWeight: 600,
  textDecoration: 'underline',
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
