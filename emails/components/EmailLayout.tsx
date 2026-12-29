import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
} from "@react-email/components";

import type { ReactNode } from "react";

import EmailHeader from "./EmailHeader";
import EmailFooter from "./EmailFooter";

interface EmailLayoutProps {
  children: ReactNode;
  preview: string;
  locale?: "es" | "en";
  baseUrl?: string;
}

export default function EmailLayout({
  children,
  preview,
  locale = "es",
  baseUrl = "https://www.labworkanalisisclinicos.com",
}: EmailLayoutProps) {
  return (
    <Html lang={locale}>
      <Head />

      <Preview>{preview}</Preview>

      <Body style={body}>
        <Container style={container}>
          {/* Encabezado institucional */}
          <EmailHeader baseUrl={baseUrl} />

          {/* Contenido dinámico */}
          <Section style={content}>
            {children}
          </Section>

          {/* Pie de página */}
          <EmailFooter
            locale={locale}
            baseUrl={baseUrl}
          />
        </Container>
      </Body>
    </Html>
  );
}

// ============================================================
// ESTILOS
// ============================================================

const body = {
  backgroundColor: "#eef5fb",
  fontFamily: "Arial, Helvetica, sans-serif",
  margin: "0",
  padding: "24px 12px",
  color: "#334155",
  WebkitTextSizeAdjust: "100%" as const,
};

const container = {
  backgroundColor: "#ffffff",
  maxWidth: "600px",
  width: "100%",
  margin: "0 auto",
  borderRadius: "12px",
  overflow: "hidden",
  border: "1px solid #d9e9f7",
};

const content = {
  padding: "24px 20px",
};