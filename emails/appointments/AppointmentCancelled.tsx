import {
  Heading,
  Text,
  Section,
  Hr,
} from "@react-email/components";

import EmailLayout from "../components/EmailLayout";
import EmailButton from "../components/EmailButton";

import {
  formatAppointmentDate,
  formatAppointmentTime,
} from "../../lib/email/formatters";

import type {
  AppointmentEmailData,
} from "../../lib/email/types";

// ============================================================
// PROPIEDADES
// ============================================================

export type AppointmentCancelledProps = Omit<
  AppointmentEmailData,
  "email" | "locale" | "baseUrl"
> & {
  locale?: "es" | "en";
  baseUrl?: string;
};

// ============================================================
// TRADUCCIONES
// ============================================================

const translations = {
  es: {
    preview: "Tu cita en Lab-Work ha sido cancelada",

    title: "Tu cita ha sido cancelada",

    cancelled: "Cita cancelada",

    greeting: "Hola",

    description:
      "Te informamos que tu cita en Lab-Work ha sido cancelada. Lamentamos los inconvenientes que esto pueda ocasionarte.",

    folio: "Folio de tu cita",

    details: "Detalles de la cita cancelada",

    modality: "Modalidad de atención",

    branchType: "Atención en sucursal",

    homeType: "Toma a domicilio",

    date: "Fecha",

    time: "Horario",

    branch: "Sucursal",

    responsibleBranch: "Sucursal responsable",

    phone: "Teléfono de la sucursal",

    button: "Consultar mis citas",

    noticeTitle: "¿Necesitas una nueva cita?",

    notice:
      "Puedes solicitar otra cita desde nuestro portal. Estamos a tu disposición para ayudarte.",

    farewell: "Gracias por confiar en nosotros.",

    team: "Equipo Lab-Work",
  },

  en: {
    preview: "Your Lab-Work appointment has been cancelled",

    title: "Your appointment has been cancelled",

    cancelled: "Appointment cancelled",

    greeting: "Hello",

    description:
      "We would like to inform you that your Lab-Work appointment has been cancelled. We apologize for any inconvenience this may cause.",

    folio: "Appointment reference number",

    details: "Cancelled appointment details",

    modality: "Appointment type",

    branchType: "In-lab appointment",

    homeType: "Home sample collection",

    date: "Date",

    time: "Time",

    branch: "Location",

    responsibleBranch: "Responsible laboratory location",

    phone: "Laboratory phone number",

    button: "View my appointments",

    noticeTitle: "Need a new appointment?",

    notice:
      "You can request another appointment through our portal. We are here to help you.",

    farewell: "Thank you for trusting us.",

    team: "The Lab-Work Team",
  },
};

// ============================================================
// COMPONENTE DE DETALLES
// ============================================================

function DetailItem({
  title,
  content,
  showDivider = true,
}: {
  title: string;
  content: string;
  showDivider?: boolean;
}) {
  return (
    <>
      <Text style={label}>
        {title}
      </Text>

      <Text style={value}>
        {content}
      </Text>

      {showDivider && (
        <Hr style={divider} />
      )}
    </>
  );
}

// ============================================================
// COMPONENTE PRINCIPAL
// ============================================================

export default function AppointmentCancelled({
  patientName,
  folio,
  appointmentDate,
  appointmentTime,
  appointmentType,
  branchName,
  branchPhone,
  appointmentUrl,
  locale = "es",
  baseUrl = "https://www.labworkanalisisclinicos.com",
}: AppointmentCancelledProps) {
  const t = translations[locale];

  const isHome = appointmentType === "home";

  const formattedDate = formatAppointmentDate(
    appointmentDate,
    locale
  );

  const formattedTime = formatAppointmentTime(
    appointmentTime,
    locale
  );

  return (
    <EmailLayout
      preview={t.preview}
      locale={locale}
      baseUrl={baseUrl}
    >
      {/* Estado de la cita */}

      <Section style={statusContainer}>
        <Text style={statusBadge}>
          {t.cancelled}
        </Text>
      </Section>

      {/* Título principal */}

      <Heading style={heading}>
        {t.title}
      </Heading>

      {/* Saludo */}

      <Text style={greeting}>
        {t.greeting}, {patientName}:
      </Text>

      {/* Descripción */}

      <Text style={paragraph}>
        {t.description}
      </Text>

      {/* Folio de la cita */}

      <Section style={folioContainer}>
        <Text style={folioLabel}>
          {t.folio}
        </Text>

        <Text style={folioValue}>
          {folio}
        </Text>
      </Section>

      {/* Detalles de la cita cancelada */}

      <Section style={detailsCard}>
        <Heading as="h2" style={detailsTitle}>
          {t.details}
        </Heading>

        <DetailItem
          title={t.modality}
          content={
            isHome
              ? t.homeType
              : t.branchType
          }
        />

        <DetailItem
          title={t.date}
          content={formattedDate}
        />

        <DetailItem
          title={t.time}
          content={formattedTime}
        />

        <DetailItem
          title={
            isHome
              ? t.responsibleBranch
              : t.branch
          }
          content={branchName}
          showDivider={Boolean(branchPhone)}
        />

        {branchPhone && (
          <DetailItem
            title={t.phone}
            content={branchPhone}
            showDivider={false}
          />
        )}
      </Section>

      {/* Botón de consulta */}

      <EmailButton href={appointmentUrl}>
        {t.button}
      </EmailButton>

      {/* Información para solicitar otra cita */}

      <Section style={noticeContainer}>
        <Text style={noticeTitle}>
          {t.noticeTitle}
        </Text>

        <Text style={noticeText}>
          {t.notice}
        </Text>
      </Section>

      {/* Despedida */}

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

AppointmentCancelled.PreviewProps = {
  patientName: "María García",

  folio: "LW-DEMO-0001",

  appointmentDate: "2026-11-27",

  appointmentTime: "08:30:00",

  appointmentType: "branch",

  branchName: "Sucursal Ajijic",

  branchAddress: "Dirección de ejemplo, Ajijic, Jalisco",

  branchPhone: "33 0000 0000",

  homeAddress: null,

  appointmentUrl: "http://localhost:3000/mi-cuenta",

  baseUrl: "http://localhost:3000",

  locale: "es",
} satisfies AppointmentCancelledProps;

// ============================================================
// ESTILOS
// ============================================================

const statusContainer = {
  textAlign: "center" as const,
  marginBottom: "16px",
};

const statusBadge = {
  display: "inline-block",
  backgroundColor: "#fef2f2",
  color: "#b91c1c",
  borderRadius: "20px",
  padding: "8px 14px",
  fontSize: "12px",
  fontWeight: 600,
  lineHeight: "18px",
  margin: "0",
};

const heading = {
  color: "#0b376d",
  fontSize: "24px",
  fontWeight: 700,
  lineHeight: "32px",
  textAlign: "center" as const,
  margin: "0 0 24px",
};

const greeting = {
  color: "#0b376d",
  fontSize: "15px",
  fontWeight: 600,
  lineHeight: "22px",
  margin: "0 0 10px",
};

const paragraph = {
  color: "#475569",
  fontSize: "14px",
  lineHeight: "23px",
  margin: "0 0 22px",
};

const folioContainer = {
  backgroundColor: "#f8fafc",
  border: "1px solid #e2e8f0",
  borderRadius: "10px",
  padding: "16px",
  marginBottom: "20px",
  textAlign: "center" as const,
};

const folioLabel = {
  color: "#64748b",
  fontSize: "12px",
  lineHeight: "18px",
  margin: "0 0 5px",
};

const folioValue = {
  color: "#0b376d",
  fontSize: "20px",
  fontWeight: 700,
  lineHeight: "28px",
  letterSpacing: "1px",
  margin: "0",
  overflowWrap: "break-word" as const,
};

const detailsCard = {
  backgroundColor: "#eef5fb",
  border: "1px solid #d9e9f7",
  borderRadius: "10px",
  padding: "18px",
};

const detailsTitle = {
  color: "#0b376d",
  fontSize: "17px",
  fontWeight: 700,
  lineHeight: "24px",
  margin: "0 0 18px",
};

const label = {
  color: "#64748b",
  fontSize: "12px",
  lineHeight: "18px",
  margin: "0 0 4px",
};

const value = {
  color: "#0b376d",
  fontSize: "15px",
  fontWeight: 600,
  lineHeight: "22px",
  margin: "0",
  overflowWrap: "break-word" as const,
};

const divider = {
  borderColor: "#d9e9f7",
  margin: "12px 0",
};

const noticeContainer = {
  backgroundColor: "#f4fbea",
  borderLeft: "4px solid #7acb3b",
  padding: "14px",
  borderRadius: "4px",
};

const noticeTitle = {
  color: "#3d6621",
  fontSize: "14px",
  fontWeight: 700,
  lineHeight: "20px",
  margin: "0 0 6px",
};

const noticeText = {
  color: "#3d6621",
  fontSize: "13px",
  lineHeight: "21px",
  margin: "0",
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