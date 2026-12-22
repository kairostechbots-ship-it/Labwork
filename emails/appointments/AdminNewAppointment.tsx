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
  AppointmentType,
} from "../../lib/email/types";

// ============================================================
// PROPIEDADES
// ============================================================

export interface AdminNewAppointmentProps {
  folio: string;
  appointmentDate: string;
  appointmentTime: string;
  appointmentType: AppointmentType;
  branchName: string;
  adminUrl: string;
  baseUrl?: string;
}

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

export default function AdminNewAppointment({
  folio,
  appointmentDate,
  appointmentTime,
  appointmentType,
  branchName,
  adminUrl,
  baseUrl = "https://www.labworkanalisisclinicos.com",
}: AdminNewAppointmentProps) {

  const isHome = appointmentType === "home";

  const formattedDate = formatAppointmentDate(
    appointmentDate,
    "es"
  );

  const formattedTime = formatAppointmentTime(
    appointmentTime,
    "es"
  );

  return (
    <EmailLayout
      preview="Nueva solicitud de cita pendiente de revisión"
      locale="es"
      baseUrl={baseUrl}
    >
      {/* Estado */}

      <Section style={statusContainer}>
        <Text style={statusBadge}>
          Pendiente de revisión
        </Text>
      </Section>

      {/* Título */}

      <Heading style={heading}>
        Nueva solicitud de cita
      </Heading>

      {/* Descripción */}

      <Text style={paragraph}>
        Se ha registrado una nueva solicitud de cita
        desde el portal de Lab-Work que requiere
        tu atención.
      </Text>

      {/* Folio */}

      <Section style={folioContainer}>
        <Text style={folioLabel}>
          Folio de la solicitud
        </Text>

        <Text style={folioValue}>
          {folio}
        </Text>
      </Section>

      {/* Información de la solicitud */}

      <Section style={detailsCard}>
        <Heading as="h2" style={detailsTitle}>
          Información de la solicitud
        </Heading>

        <DetailItem
          title="Modalidad de atención"
          content={
            isHome
              ? "Toma a domicilio"
              : "Atención en sucursal"
          }
        />

        <DetailItem
          title="Fecha solicitada"
          content={formattedDate}
        />

        <DetailItem
          title="Horario solicitado"
          content={formattedTime}
        />

        <DetailItem
          title={
            isHome
              ? "Sucursal responsable"
              : "Sucursal asignada"
          }
          content={branchName}
          showDivider={false}
        />
      </Section>

      {/* Botón */}

      <EmailButton href={adminUrl}>
        Revisar solicitud
      </EmailButton>

      {/* Aviso administrativo */}

      <Section style={noticeContainer}>
        <Text style={noticeTitle}>
          Acción requerida
        </Text>

        <Text style={noticeText}>
          Ingresa al panel administrativo para
          consultar la información del paciente
          y gestionar esta solicitud.
        </Text>
      </Section>

      {/* Despedida */}

      <Text style={farewell}>
        Notificación interna del sistema.
      </Text>

      <Text style={team}>
        Sistema Lab-Work
      </Text>
    </EmailLayout>
  );
}

// ============================================================
// DATOS DE PRUEBA
// ============================================================

AdminNewAppointment.PreviewProps = {
  folio: "LW-DEMO-0001",

  appointmentDate: "2026-11-27",

  appointmentTime: "08:30:00",

  appointmentType: "branch",

  branchName: "Sucursal Ajijic",

  adminUrl: "http://localhost:3000/admin",

  baseUrl: "http://localhost:3000",
} satisfies AdminNewAppointmentProps;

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
  backgroundColor: "#fff7e6",
  borderLeft: "4px solid #eab308",
  padding: "14px",
  borderRadius: "4px",
};

const noticeTitle = {
  color: "#92600b",
  fontSize: "14px",
  fontWeight: 700,
  lineHeight: "20px",
  margin: "0 0 6px",
};

const noticeText = {
  color: "#92600b",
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