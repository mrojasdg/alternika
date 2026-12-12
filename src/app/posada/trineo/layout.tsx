import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Trineo Navideño | Posada Pineda 2026",
  description:
    "Juego interactivo Trineo Navideño con temporizador de 3 minutos para la Posada Pineda 2026.",
};

export default function TrineoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
