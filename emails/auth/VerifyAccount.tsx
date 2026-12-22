import React from 'react';
import {
  Heading,
  Text,
  Section,
  Link,
} from "@react-email/components";

import EmailLayout from "../components/EmailLayout";
import EmailButton from "../components/EmailButton";

// ============================================================
// PROPIEDADES
// ============================================================

export interface VerifyAccountProps {
  patientName: string;
  verificationUrl: string;
  expiresInHours: number;
  locale?: "es" | "en";
  baseUrl?: string;
}

// ============================================================
// TRADUCCIONES
// ============================================================

const translations = {
  es: {
    preview: "Confirma tu correo electrónico en Lab-Work",

    title: "¡Bienvenido a Lab-Work!",

    greeting: "Hola",

    description:
      "Gracias por crear tu cuenta en nuestro portal de pacientes. Para completar tu registro, necesitamos confirmar tu correo electrónico.",

    button: "Verificar mi correo",

    expirationTitle: "Seguridad de tu cuenta",

    expiration: (hours: number) =>
      `Por tu seguridad, este enlace estará disponible durante ${hours} horas y solamente podrá utilizarse una vez.`,

    alternative:
      "Si el botón no funciona, copia y pega el siguiente enlace en tu navegador:",

    ignore:
      "Si no solicitaste la creación de esta cuenta, puedes ignorar este correo.",

    farewell: "Gracias por confiar en nosotros.",

    team: "Equipo Lab-Work",
  },

  en: {
    preview: "Confirm your Lab-Work email address",

    title: "Welcome to Lab-Work!",

    greeting: "Hello",

    description:
      "Thank you for creating an account on our patient portal. To complete your registration, we need to confirm your email address.",

    button: "Verify my email",

    expirationTitle: "Account security",

    expiration: (hours: number) =>
      `For your security, this link will expire in ${hours} hours and can only be used once.`,

    alternative:
      "If the button does not work, copy and paste the following link into your browser:",

    ignore:
      "If you did not request this account, you can safely ignore this email.",

    farewell: "Thank you for trusting us.",

    team: "The Lab-Work Team",
  },
};

// ============================================================
// COMPONENTE PRINCIPAL
// ============================================================

export default function VerifyAccount({
  patientName,
  verificationUrl,
  expiresInHours,
  locale = "es",
  baseUrl = "https://labworkanalisisclinicos.com",
}: VerifyAccountProps) {
  const t = translations[locale];

  return (
    <EmailLayout
      preview={t.preview}
      locale={locale}
      baseUrl={baseUrl}
    >
      <Heading style={heading}>
        {t.title}
      </Heading>

      <Text style={greeting}>
        {t.greeting}, {patientName}:
      </Text>

      <Text style={paragraph}>
        {t.description}
      </Text>

      <EmailButton href={verificationUrl}>
        {t.button}
      </EmailButton>

      <Section style={noticeContainer}>
        <Text style={noticeTitle}>
          {t.expirationTitle}
        </Text>

        <Text style={noticeText}>
          {t.expiration(expiresInHours)}
        </Text>
      </Section>

      <Text style={alternativeText}>
        {t.alternative}
      </Text>

      <Link
        href={verificationUrl}
        style={verificationLink}
      >
        {verificationUrl}
      </Link>

      <Text style={ignoreText}>
        {t.ignore}
      </Text>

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

VerifyAccount.PreviewProps = {
  patientName: "María García",

  verificationUrl:
    "http://localhost:3000/verificar-correo?token=demo-token",

  expiresInHours: 24,

  locale: "es",

  baseUrl: "http://localhost:3000",
} satisfies VerifyAccountProps;

// ============================================================
// ESTILOS
// ============================================================

const heading = {
  color: "#0b376d",
  fontSize: "26px",
  fontWeight: 700,
  lineHeight: "34px",
  textAlign: "center" as const,
  margin: "0 0 24px",
};

const greeting = {
  color: "#0b376d",
  fontSize: "15px",
  fontWeight: 600,
  lineHeight: "22px",
  margin: "0 0 12px",
};

const paragraph = {
  color: "#475569",
  fontSize: "14px",
  lineHeight: "24px",
  margin: "0 0 20px",
};

const noticeContainer = {
  backgroundColor: "#f4fbea",
  borderLeft: "4px solid #7acb3b",
  padding: "16px",
  borderRadius: "6px",
  margin: "24px 0",
};

const noticeTitle = {
  color: "#3d6621",
  fontSize: "14px",
  fontWeight: 700,
  margin: "0 0 6px",
};

const noticeText = {
  color: "#3d6621",
  fontSize: "13px",
  lineHeight: "21px",
  margin: "0",
};

const alternativeText = {
  color: "#64748b",
  fontSize: "12px",
  lineHeight: "20px",
  margin: "20px 0 8px",
};

const verificationLink = {
  color: "#185f9b",
  fontSize: "12px",
  lineHeight: "20px",
  textDecoration: "underline",
  wordBreak: "break-all" as const,
};

const ignoreText = {
  color: "#64748b",
  fontSize: "12px",
  lineHeight: "20px",
  margin: "24px 0",
};

const farewell = {
  color: "#475569",
  fontSize: "14px",
  lineHeight: "22px",
  margin: "24px 0 5px",
};

const team = {
  color: "#0b376d",
  fontSize: "14px",
  fontWeight: 700,
  lineHeight: "22px",
  margin: "0",
};