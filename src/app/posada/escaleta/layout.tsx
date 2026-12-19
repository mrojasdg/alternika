import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Escaleta de la Noche | Posada Pineda 2026",
  description: "Orden de actividades para la Posada Pineda 2026.",
  robots: { index: false, follow: false },
};

export default function EscaletaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
