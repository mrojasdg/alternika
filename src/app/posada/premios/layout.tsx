import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Navidad Pineda Awards 2026 | Posada Pineda",
  description:
    "Gala oficial Navidad Pineda Awards 2026 con 10 categorías especiales y ceremonia interactiva.",
};

export default function PremiosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
