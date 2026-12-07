import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Posada Familiar | Ruleta Digital & Juegos Navideños",
  description:
    "Centro interactivo de juegos para la Posada: Ruleta digital, sorteo rápido de equipos 6 vs 6, grupos de 10 personas y dinámicas navideñas.",
};

export default function PosadaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
