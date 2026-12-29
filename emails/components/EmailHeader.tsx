import { Img, Section } from "@react-email/components";

interface EmailHeaderProps {
  baseUrl: string;
}

export default function EmailHeader({
  baseUrl,
}: EmailHeaderProps) {
  return (
    <Section style={header}>
      <Img
        src={`${baseUrl.replace(/\/+$/, "")}/images/labwork-logo-white.png`}
        alt="Lab-Work Análisis Clínicos"
        width={230}
        style={logo}
      />
    </Section>
  );
}

const header = {
  backgroundColor: "#0b376d",
  padding: "24px 20px",
  borderBottom: "4px solid #7acb3b",
  textAlign: "center" as const,
};

const logo = {
  display: "block",
  margin: "0 auto",
  maxWidth: "100%",
  height: "auto",
};