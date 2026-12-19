import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Control Remoto | Posada Pineda 2026",
  description:
    "Control remoto en tiempo real para manejar la Ruleta, el Trineo Navideño y los Navidad Pineda Awards desde el celular.",
  robots: { index: false, follow: false },
};

export default function PosadaControlLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
