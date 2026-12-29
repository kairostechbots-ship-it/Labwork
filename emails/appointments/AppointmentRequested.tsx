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

// ============================================================
// PROPIEDADES
// ============================================================

export interface AppointmentRequestedProps {
  patientName: string;
  folio: string;

  appointmentDate: string;
  appointmentTime: string;
  appointmentType: "branch" | "home";

  branchName: string;
  branchAddress?: string | null;
  branchPhone?: string | null;

  homeAddress?: string | null;

  appointmentUrl: string;

  locale?: "es" | "en";
  baseUrl?: string;
}

// ============================================================
// TRADUCCIONES
// ============================================================

const translations = {
  es: {
    preview: "Hemos recibido tu solicitud de cita",

    title: "¡Solicitud de cita recibida!",

    greeting: "Hola",

    description:
      "Gracias por elegir Lab-Work. Hemos recibido tu solicitud correctamente. Nuestro equipo revisará la información para confirmar tu visita.",

    details: "Detalles de tu solicitud",

    folio: "Folio de solicitud",

    date: "Fecha solicitada",

    time: "Horario solicitado",

    modality: "Modalidad de atención",

    branchType: "Atención en sucursal",

    homeType: "Toma a domicilio",

    branch: "Sucursal",

    responsibleBranch: "Sucursal responsable",

    branchAddress: "Dirección de la sucursal",

    homeAddress: "Dirección de la visita",

    phone: "Teléfono de la sucursal",

    pending: "Pendiente de confirmación",

    button: "Consultar mi cita",

    notice:
      "Te notificaremos por correo electrónico cuando tu cita sea confirmada. Por el momento, tu solicitud se encuentra pendiente de revisión.",

    farewell: "Gracias por confiar en nosotros.",

    team: "Equipo Lab-Work",
  },

  en: {
    preview: "We have received your appointment request",

    title: "Appointment request received!",

    greeting: "Hello",

    description:
      "Thank you for choosing Lab-Work. We have received your appointment request. Our team will review your information to confirm your visit.",

    details: "Appointment request details",

    folio: "Request reference number",

    date: "Requested date",

    time: "Requested time",

    modality: "Appointment type",

    branchType: "In-lab appointment",

    homeType: "Home sample collection",

    branch: "Location",

    responsibleBranch: "Responsible laboratory location",

    branchAddress: "Laboratory address",

    homeAddress: "Visit address",

    phone: "Laboratory phone number",

    pending: "Pending confirmation",

    button: "View my appointment",

    notice:
      "We will notify you by email once your appointment is confirmed. Your request is currently pending review.",

    farewell: "Thank you for trusting us.",

    team: "The Lab-Work Team",
  },
};

// ============================================================
// COMPONENTE REUTILIZABLE PARA LOS DETALLES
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

export default function AppointmentRequested({
  patientName,
  folio,
  appointmentDate,
  appointmentTime,
  appointmentType,
  branchName,
  branchAddress,
  branchPhone,
  homeAddress,
  appointmentUrl,
  locale = "es",
  baseUrl = "https://www.labworkanalisisclinicos.com",
}: AppointmentRequestedProps) {
  const t = translations[locale];

  const isHome = appointmentType === "home";

  // Funciones importadas desde lib/email/formatters.ts

  const formattedDate = formatAppointmentDate(
    appointmentDate,
    locale
  );

  const formattedTime = formatAppointmentTime(
    appointmentTime,
    locale
  );

  // Dirección según la modalidad de atención

  const address = isHome
    ? homeAddress
    : branchAddress;

  return (
    <EmailLayout
      preview={t.preview}
      locale={locale}
      baseUrl={baseUrl}
    >
      {/* Estado de la solicitud */}

      <Section style={statusContainer}>
        <Text style={statusBadge}>
          {t.pending}
        </Text>
      </Section>

      {/* Título principal */}

      <Heading style={heading}>
        {t.title}
      </Heading>

      {/* Saludo al paciente */}

      <Text style={greeting}>
        {t.greeting}, {patientName}:
      </Text>

      {/* Descripción */}

      <Text style={paragraph}>
        {t.description}
      </Text>

      {/* Folio de la solicitud */}

      <Section style={folioContainer}>
        <Text style={folioLabel}>
          {t.folio}
        </Text>

        <Text style={folioValue}>
          {folio}
        </Text>
      </Section>

      {/* Información de la cita */}

      <Section style={detailsCard}>
        <Heading as="h2" style={detailsTitle}>
          {t.details}
        </Heading>

        {/* Modalidad de atención */}

        <DetailItem
          title={t.modality}
          content={
            isHome
              ? t.homeType
              : t.branchType
          }
        />

        {/* Fecha solicitada */}

        <DetailItem
          title={t.date}
          content={formattedDate}
        />

        {/* Horario solicitado */}

        <DetailItem
          title={t.time}
          content={formattedTime}
        />

        {/* Sucursal */}

        <DetailItem
          title={
            isHome
              ? t.responsibleBranch
              : t.branch
          }
          content={branchName}
          showDivider={
            Boolean(address || branchPhone)
          }
        />

        {/* Dirección */}

        {address && (
          <DetailItem
            title={
              isHome
                ? t.homeAddress
                : t.branchAddress
            }
            content={address}
            showDivider={Boolean(branchPhone)}
          />
        )}

        {/* Teléfono de la sucursal */}

        {branchPhone && (
          <DetailItem
            title={t.phone}
            content={branchPhone}
            showDivider={false}
          />
        )}
      </Section>

      {/* Botón para consultar la cita */}

      <EmailButton href={appointmentUrl}>
        {t.button}
      </EmailButton>

      {/* Aviso informativo */}

      <Section style={noticeContainer}>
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
// No se utilizan para los envíos reales.
// ============================================================

AppointmentRequested.PreviewProps = {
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
} satisfies AppointmentRequestedProps;

// ============================================================
// ESTILOS
// ============================================================

const statusContainer = {
  textAlign: "center" as const,
  marginBottom: "16px",
};

const statusBadge = {
  display: "inline-block",
  backgroundColor: "#fff7e6",
  color: "#92600b",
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
  padding: "12px 14px",
  borderRadius: "4px",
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