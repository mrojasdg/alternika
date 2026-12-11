import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Posada Pineda 2026",
  description:
    "Ruleta digital, sorteo rápido de equipos 6 vs 6, grupos de 10 personas y juegos de la Posada Pineda 2026.",
};

export default function PosadaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
