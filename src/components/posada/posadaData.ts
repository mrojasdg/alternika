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
  "Fernando (güero)",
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
  | "trivia"
  | "mimica"
  | "retos"
  | "loteria"
  | "marcador";

export interface PosadaGameItem {
  id: PosadaGameId;
  title: string;
  shortTitle: string;
  description: string;
  badge: string;
  status: "ready" | "coming_soon";
  accent: string;
  emoji: string;
}

export const POSADA_GAMES: PosadaGameItem[] = [
  {
    id: "ruleta",
    title: "Ruleta Digital",
    shortTitle: "Ruleta",
    description:
      "Sortea 1 persona al azar, arma 2 equipos de 6 al instante o escoge 10 participantes rápido.",
    badge: "Disponible",
    status: "ready",
    accent: "from-amber-400 to-rose-500",
    emoji: "🎡",
  },
  {
    id: "trivia",
    title: "Trivia Navideña",
    shortTitle: "Trivia",
    description:
      "Preguntas rápidas de cultura, familia y Navidad con temporizador y puntaje en vivo.",
    badge: "Próximamente",
    status: "coming_soon",
    accent: "from-emerald-400 to-teal-500",
    emoji: "🎄",
  },
  {
    id: "mimica",
    title: "Dígalo con Mímica",
    shortTitle: "Mímica",
    description:
      "Tarjetas aleatorias de películas, canciones y frases para adivinar contra reloj.",
    badge: "Próximamente",
    status: "coming_soon",
    accent: "from-sky-400 to-indigo-500",
    emoji: "🎭",
  },
  {
    id: "retos",
    title: "Retos y Castigos",
    shortTitle: "Retos",
    description:
      "Dinámicas divertidas, retos familiares y castigos exprés para encender el ambiente.",
    badge: "Próximamente",
    status: "coming_soon",
    accent: "from-rose-400 to-pink-600",
    emoji: "🔥",
  },
  {
    id: "loteria",
    title: "Lotería / Bingo",
    shortTitle: "Lotería",
    description:
      "Baraja digital automática con historial de cartas cantadas para toda la familia.",
    badge: "Próximamente",
    status: "coming_soon",
    accent: "from-purple-400 to-fuchsia-500",
    emoji: "🃏",
  },
  {
    id: "marcador",
    title: "Marcador de Equipos",
    shortTitle: "Marcador",
    description:
      "Lleva el tablero de puntos entre los equipos durante toda la posada.",
    badge: "Próximamente",
    status: "coming_soon",
    accent: "from-amber-300 to-yellow-500",
    emoji: "🏆",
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
