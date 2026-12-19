export interface Participant {
  id: string;
  name: string;
  active: boolean;
}

export const INITIAL_PARTICIPANTS_NAMES: string[] = [
  "Luis Pineda",
  "Lupita Cervantes",
  "Lupita Pineda",
  "Anilú Pineda",
  "Auxilio Pineda",
  "Raúl Pineda",
  "Carlos Pineda",
  "Charly Pineda",
  "Liz Mora",
  "Felipe Pineda",
  "Chary Martínez",
  "Harumi Pineda",
  "Pollo",
  "Rodrigo",
  "Yuriko Pineda",
  "Mau",
  "Korei Pineda",
  "Ángel Pineda",
  "Jeni Reyes",
  "Valeria",
  "Aurelio",
  "Chuy Pineda",
  "Manuel León",
  "Sandy León",
  "Diego Velazco",
  "Osvaldo",
  "Manuelito",
  "Natalia",
  "El güero",
  "Iván",
  "Sandy Pineda",
  "Luisa Fernanda",
];

export function createDefaultParticipants(): Participant[] {
  return INITIAL_PARTICIPANTS_NAMES.map((name, idx) => ({
    id: `p-${idx + 1}`,
    name,
    active: true,
  }));
}

export type PosadaGameId =
  | "ruleta"
  | "trineo-navideno"
  | "navidad-pineda-awards"
  | "escaleta";

export interface PosadaGameItem {
  id: PosadaGameId;
  title: string;
  shortTitle: string;
  description: string;
  badge: string;
  status: "ready" | "coming_soon";
  accent: string;
  emoji: string;
  href?: string;
}

export const POSADA_GAMES: PosadaGameItem[] = [
  {
    id: "ruleta",
    title: "Ruleta Digital",
    shortTitle: "Ruleta Digital",
    description:
      "Sortea 1 persona al azar, arma 2 equipos de 6 al instante o escoge 10 participantes rápido.",
    badge: "Disponible",
    status: "ready",
    accent: "from-amber-400 to-rose-500",
    emoji: "🎡",
  },
  {
    id: "trineo-navideno",
    title: "Trineo navideño",
    shortTitle: "Trineo navideño",
    description:
      "Juego rápido por equipos con 4 minutos y fotos aleatorias (con contraseña hasta el día del evento).",
    badge: "Con contraseña",
    status: "ready",
    accent: "from-emerald-400 to-teal-500",
    emoji: "🛷",
    href: "/posada/trineo",
  },
  {
    id: "navidad-pineda-awards",
    title: "Navidad Pineda Awards",
    shortTitle: "Navidad Pineda Awards",
    description:
      "Gala oficial 2026 con 10 categorías especiales y ceremonia interactiva en pantalla.",
    badge: "Disponible",
    status: "ready",
    accent: "from-amber-300 to-yellow-500",
    emoji: "🏆",
    href: "/posada/premios",
  },
  {
    id: "escaleta",
    title: "Escaleta",
    shortTitle: "Escaleta",
    description: "Orden de actividades de la Posada Pineda 2026.",
    badge: "Disponible",
    status: "ready",
    accent: "from-amber-200 to-amber-500",
    emoji: "📋",
    href: "/posada/escaleta",
  },
];

// Paleta festiva de alto contraste para los 28 gajos de la ruleta
export const WHEEL_SLICE_COLORS: { bg: string; text: string }[] = [
  { bg: "#be123c", text: "#ffffff" }, // Rojo posada / carmesí
  { bg: "#047857", text: "#ffffff" }, // Verde pino
  { bg: "#d97706", text: "#090d16" }, // Dorado cálido
  { bg: "#0f766e", text: "#ffffff" }, // Verde turquesa navideño
  { bg: "#9f1239", text: "#ffffff" }, // Vino festivo
  { bg: "#15803d", text: "#ffffff" }, // Verde esmeralda
  { bg: "#f59e0b", text: "#090d16" }, // Oro brillante
];

/**
 * Fisher-Yates unbiased shuffle
 */
export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
