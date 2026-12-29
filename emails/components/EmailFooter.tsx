import {
  Section,
  Text,
  Link,
  Hr,
} from "@react-email/components";

interface EmailFooterProps {
  locale?: "es" | "en";
  baseUrl: string;
}

export default function EmailFooter({
  locale = "es",
  baseUrl,
}: EmailFooterProps) {
  const isEnglish = locale === "en";

  return (
    <Section style={footer}>
      <Hr style={divider} />

      <Text style={brand}>
        Lab-Work Análisis Clínicos
      </Text>

      <Text style={description}>
        {isEnglish
          ? "Committed to your health and well-being."
          : "Comprometidos con tu salud y bienestar."}
      </Text>

      <Link href={baseUrl} style={link}>
        {baseUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
      </Link>

      <Text style={disclaimer}>
        {isEnglish
          ? "This is an automated email. Please do not reply to this message."
          : "Este es un correo automático. Por favor, no respondas a este mensaje."}
      </Text>

      <Text style={copyright}>
        © {new Date().getFullYear()} Lab-Work.{" "}
        {isEnglish
          ? "All rights reserved."
          : "Todos los derechos reservados."}
      </Text>
    </Section>
  );
}

const footer = {
  backgroundColor: "#f8fafc",
  padding: "24px 28px",
  textAlign: "center" as const,
  borderBottom: "4px solid #7acb3b",
};

const divider = {
  borderColor: "#e2e8f0",
  margin: "0 0 24px",
};

const brand = {
  color: "#0b376d",
  fontSize: "15px",
  fontWeight: 700,
  margin: "0 0 8px",
};

const description = {
  color: "#64748b",
  fontSize: "13px",
  lineHeight: "20px",
  margin: "0 0 12px",
};

const link = {
  color: "#185f9b",
  fontSize: "13px",
  textDecoration: "underline",
};

const disclaimer = {
  color: "#64748b",
  fontSize: "11px",
  lineHeight: "18px",
  margin: "20px 0 8px",
};

const copyright = {
  color: "#64748b",
  fontSize: "11px",
  margin: "0",
};