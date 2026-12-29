import {
  Heading,
  Text,
  Section,
  Button,
  Hr,
} from '@react-email/components';

import EmailLayout from '../components/EmailLayout';

interface ContactReceivedProps {
  name: string;
  locale?: 'es' | 'en';
  baseUrl?: string;
}

const translations = {
  es: {
    preview: 'Hemos recibido tu mensaje',
    badge: 'CONFIRMACIÓN DE CONTACTO',
    heading: '¡Recibimos tu mensaje!',
    greeting: 'Hola',
    description:
      'Gracias por comunicarte con LabWork Análisis Clínicos. Hemos recibido tu mensaje correctamente.',
    noticeTitle: '¿Qué sigue?',
    notice:
      'Nuestro equipo revisará tu solicitud y se pondrá en contacto contigo a través del medio que nos proporcionaste.',
    closing:
      'Agradecemos tu confianza y la oportunidad de atenderte.',
    button: 'Visitar nuestro sitio web',
    footer:
      'Este correo es una confirmación automática de recepción y no representa una cita confirmada ni una valoración médica.',
  },

  en: {
    preview: 'We have received your message',
    badge: 'CONTACT CONFIRMATION',
    heading: 'We received your message!',
    greeting: 'Hello',
    description:
      'Thank you for contacting LabWork Clinical Laboratory. We have successfully received your message.',
    noticeTitle: 'What happens next?',
    notice:
      'Our team will review your request and contact you using the contact information you provided.',
    closing:
      'Thank you for your trust and the opportunity to assist you.',
    button: 'Visit our website',
    footer:
      'This email is an automatic acknowledgment and does not represent a confirmed appointment or medical assessment.',
  },
};

export default function ContactReceived({
  name,
  locale = 'es',
  baseUrl = 'https://labworkanalisisclinicos.com',
}: ContactReceivedProps) {
  const t = translations[locale];

  return (
    <EmailLayout
      preview={t.preview}
      locale={locale}
      baseUrl={baseUrl}
    >
      <Section style={iconSection}>
        <Text style={successIcon}>
          ✓
        </Text>
      </Section>

      <Text style={badge}>
        {t.badge}
      </Text>

      <Heading style={heading}>
        {t.heading}
      </Heading>

      <Text style={greeting}>
        {t.greeting}, {name}.
      </Text>

      <Text style={description}>
        {t.description}
      </Text>

      <Section style={notice}>
        <Text style={noticeTitle}>
          {t.noticeTitle}
        </Text>

        <Text style={noticeText}>
          {t.notice}
        </Text>
      </Section>

      <Text style={description}>
        {t.closing}
      </Text>

      <Section style={buttonSection}>
        <Button
          href={baseUrl}
          style={button}
        >
          {t.button}
        </Button>
      </Section>

      <Hr style={divider} />

      <Text style={footerNote}>
        {t.footer}
      </Text>
    </EmailLayout>
  );
}

// ============================================================
// ESTILOS
// ============================================================

const iconSection = {
  textAlign: 'center' as const,
  marginBottom: '18px',
};

const successIcon = {
  backgroundColor: '#eaf6df',
  color: '#579b24',
  fontSize: '30px',
  fontWeight: '700',
  width: '64px',
  height: '64px',
  lineHeight: '64px',
  borderRadius: '50%',
  margin: '0 auto',
  textAlign: 'center' as const,
};

const badge = {
  color: '#579b24',
  fontSize: '11px',
  fontWeight: '700',
  letterSpacing: '1.8px',
  textAlign: 'center' as const,
  margin: '0 0 8px',
};

const heading = {
  color: '#0b376d',
  fontSize: '28px',
  fontWeight: '700',
  lineHeight: '36px',
  textAlign: 'center' as const,
  margin: '0 0 24px',
};

const greeting = {
  color: '#0b376d',
  fontSize: '16px',
  fontWeight: '700',
  overflowWrap: 'anywhere' as const,
  margin: '0 0 12px',
};

const description = {
  color: '#475569',
  fontSize: '14px',
  lineHeight: '24px',
  margin: '0 0 20px',
};

const notice = {
  backgroundColor: '#f1f8e9',
  border: '1px solid #dcebcf',
  borderRadius: '10px',
  padding: '18px',
  margin: '24px 0',
};

const noticeTitle = {
  color: '#426b27',
  fontSize: '15px',
  fontWeight: '700',
  margin: '0 0 8px',
};

const noticeText = {
  color: '#426b27',
  fontSize: '13px',
  lineHeight: '22px',
  margin: '0',
};

const buttonSection = {
  textAlign: 'center' as const,
  margin: '28px 0',
};

const button = {
  backgroundColor: '#0b376d',
  color: '#ffffff',
  borderRadius: '8px',
  padding: '14px 26px',
  fontSize: '14px',
  fontWeight: '700',
  textDecoration: 'none',
};

const divider = {
  borderColor: '#d9e9f7',
  margin: '24px 0 16px',
};

const footerNote = {
  color: '#94a3b8',
  fontSize: '11px',
  lineHeight: '18px',
  textAlign: 'center' as const,
};