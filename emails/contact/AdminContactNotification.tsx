import {
  Heading,
  Text,
  Section,
  Hr,
} from '@react-email/components';

import EmailLayout from '../components/EmailLayout';

interface AdminContactNotificationProps {
  name: string;
  contact: string;
  subject: string;
  message: string;
  baseUrl?: string;
}

const subjectLabels: Record<string, string> = {
  estudios: 'Información sobre estudios',
  cita: 'Información sobre citas',
  sucursal: 'Información sobre sucursales',
  otro: 'Otro motivo',
};

export default function AdminContactNotification({
  name,
  contact,
  subject,
  message,
  baseUrl = 'https://labworkanalisisclinicos.com',
}: AdminContactNotificationProps) {
  return (
    <EmailLayout
      preview="Nuevo mensaje desde el sitio web de LabWork"
      locale="es"
      baseUrl={baseUrl}
    >
      <Text style={badge}>
        FORMULARIO DE CONTACTO
      </Text>

      <Heading style={heading}>
        Nuevo mensaje de contacto
      </Heading>

      <Text style={description}>
        Una persona ha enviado un mensaje a través
        del formulario de contacto del sitio web
        de LabWork.
      </Text>

      <Section style={details}>
        <Text style={label}>
          Nombre completo
        </Text>

        <Text style={value}>
          {name}
        </Text>

        <Hr style={divider} />

        <Text style={label}>
          Correo electrónico o teléfono
        </Text>

        <Text style={value}>
          {contact}
        </Text>

        <Hr style={divider} />

        <Text style={label}>
          Motivo de contacto
        </Text>

        <Text style={value}>
          {subjectLabels[subject] || subject}
        </Text>
      </Section>

      <Text style={messageTitle}>
        Mensaje recibido
      </Text>

      <Section style={messageBox}>
        <Text style={messageText}>
          {message}
        </Text>
      </Section>

      <Section style={notice}>
        <Text style={noticeText}>
          Utiliza el medio de contacto proporcionado
          para dar seguimiento a esta solicitud.
        </Text>
      </Section>

      <Hr style={divider} />

      <Text style={footerNote}>
        Esta notificación fue generada automáticamente
        desde el formulario de contacto del sitio web
        de LabWork.
      </Text>
    </EmailLayout>
  );
}

// ============================================================
// ESTILOS
// ============================================================

const badge = {
  color: '#579b24',
  fontSize: '11px',
  fontWeight: '700',
  letterSpacing: '1.8px',
  margin: '0 0 8px',
};

const heading = {
  color: '#0b376d',
  fontSize: '26px',
  fontWeight: '700',
  lineHeight: '34px',
  margin: '0 0 12px',
};

const description = {
  color: '#64748b',
  fontSize: '14px',
  lineHeight: '23px',
  margin: '0 0 24px',
};

const details = {
  backgroundColor: '#f4f8fc',
  border: '1px solid #d9e9f7',
  borderRadius: '10px',
  padding: '20px',
};

const label = {
  color: '#64748b',
  fontSize: '12px',
  fontWeight: '600',
  margin: '0 0 5px',
};

const value = {
  color: '#0b376d',
  fontSize: '15px',
  fontWeight: '600',
  lineHeight: '23px',
  overflowWrap: 'anywhere' as const,
  margin: '0',
};

const divider = {
  borderColor: '#d9e9f7',
  margin: '16px 0',
};

const messageTitle = {
  color: '#0b376d',
  fontSize: '15px',
  fontWeight: '700',
  margin: '24px 0 10px',
};

const messageBox = {
  backgroundColor: '#ffffff',
  border: '1px solid #d9e9f7',
  borderLeft: '4px solid #7acb3b',
  borderRadius: '8px',
  padding: '16px',
};

const messageText = {
  color: '#334155',
  fontSize: '14px',
  lineHeight: '24px',
  whiteSpace: 'pre-wrap' as const,
  overflowWrap: 'anywhere' as const,
  margin: '0',
};

const notice = {
  backgroundColor: '#f1f8e9',
  borderRadius: '8px',
  padding: '12px 16px',
  marginTop: '24px',
};

const noticeText = {
  color: '#426b27',
  fontSize: '12px',
  lineHeight: '20px',
  margin: '0',
};

const footerNote = {
  color: '#94a3b8',
  fontSize: '11px',
  lineHeight: '18px',
  textAlign: 'center' as const,
};