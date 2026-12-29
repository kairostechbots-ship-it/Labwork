import {
  Button,
  Section,
} from "@react-email/components";
import type { ReactNode } from "react";

interface EmailButtonProps {
  href: string;
  children: ReactNode;
  variant?: "primary" | "accent";
}

export default function EmailButton({
  href,
  children,
  variant = "primary",
}: EmailButtonProps) {
  return (
    <Section style={container}>
      <Button
        href={href}
        style={{
          ...button,
          backgroundColor:
            variant === "primary"
              ? "#0b376d"
              : "#498023",
        }}
      >
        {children}
      </Button>
    </Section>
  );
}

const container = {
  textAlign: "center" as const,
  margin: "28px 0",
};

const button = {
  display: "inline-block",
  padding: "14px 30px",
  borderRadius: "8px",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: 600,
  textDecoration: "none",
  textAlign: "center" as const,
};