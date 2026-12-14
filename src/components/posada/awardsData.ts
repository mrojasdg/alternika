export interface AwardCategory {
  id: string;
  number: string;
  title: string;
  tagline: string;
  emoji: string;
  image: string;
}

export const AWARD_NOMINEES: string[] = [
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
  "Rafa",
  "El güero",
  "Iván",
  "Sandy Pineda",
  "Luisa Fernanda",
];

// Alphabetically sorted list for display in voting UI (keeps AWARD_NOMINEES indices intact for Supabase vote codes)
export const AWARD_NOMINEES_SORTED: string[] = [...AWARD_NOMINEES].sort(
  (a, b) => a.localeCompare(b, "es", { sensitivity: "base" })
);

export const AWARD_CATEGORIES: AwardCategory[] = [
  {
    id: "mas-fiestero",
    number: "01",
    title: "El/La más fiester@ del 2026",
    tagline:
      "El alma de la posada, el primero en encender el ambiente y el último en despedirse.",
    emoji: "🪩",
    image: "/img/posada/awards/01-fiestero.webp",
  },
  {
    id: "mas-te-x-8",
    number: "02",
    title: "El/La más Té x 8 del 2026",
    tagline:
      "Maestro oficial del brindis, las mezclas legendarias y la buena copa en cada reunión.",
    emoji: "🥂",
    image: "/img/posada/awards/02-te-x-8.webp",
  },
  {
    id: "mas-fit",
    number: "03",
    title: "El/La más fit del 2026",
    tagline:
      "Disciplina, entrenamiento y constancia de acero incluso frente a los tamales y el ponche.",
    emoji: "💪",
    image: "/img/posada/awards/03-fit.webp",
  },
  {
    id: "desaparecido-del-ano",
    number: "04",
    title: "El/La desaparecid@ del año 2026",
    tagline:
      "Misterio familiar del año: pocos lo ven en el calendario, pero todos lo celebran cuando llega.",
    emoji: "👻",
    image: "/img/posada/awards/04-desaparecido.webp",
  },
  {
    id: "chef-estrella",
    number: "05",
    title: "El/La chef estrella del 2026",
    tagline:
      "Sazón indiscutible, platillos memorables y la persona a la que siempre le piden repetir.",
    emoji: "👨‍🍳",
    image: "/img/posada/awards/05-chef-estrella.webp",
  },
  {
    id: "mas-dramatico",
    number: "06",
    title: "El/La más dramátic@ del 2026",
    tagline:
      "Actuación digna de estatuilla dorada en cada historia, anécdota o reacción familiar.",
    emoji: "🎭",
    image: "/img/posada/awards/06-dramatico.webp",
  },
  {
    id: "mas-grinch",
    number: "07",
    title: "El/La más grinch del 2026",
    tagline:
      "Se resiste a los villancicos y las fotos grupales, pero en el fondo ama la posada.",
    emoji: "🎄",
    image: "/img/posada/awards/07-grinch.webp",
  },
  {
    id: "paty-chapoy-pedrito-sola",
    number: "08",
    title: "El/La más Paty Chapoy / Pedrito Sola del 2026",
    tagline:
      "Siempre con la exclusiva del día, el chisme en vivo y el comentario más esperado.",
    emoji: "🎙️",
    image: "/img/posada/awards/08-chisme.webp",
  },
  {
    id: "mas-madrugador",
    number: "09",
    title: "El/La más madrugador del 2026",
    tagline:
      "Cuando la fiesta apenas termina, ya está despierto, fresco y con café en mano.",
    emoji: "🌅",
    image: "/img/posada/awards/10-madrugador.webp",
  },
  {
    id: "mas-buena-onda",
    number: "10",
    title: "El/La más buena onda del 2026",
    tagline:
      "Siempre con la mejor actitud, sonrisa contagiosa y vibra increíble en toda la familia.",
    emoji: "🌟",
    image: "/img/posada/awards/10-buena-onda.webp",
  },
];

export const AWARD_CODE_PREFIX = "AW26_";

export function getAwardVoteCode(
  categoryId: string,
  nomineeName: string
): string | null {
  const cat = AWARD_CATEGORIES.find((c) => c.id === categoryId);
  const nomIdx = AWARD_NOMINEES.indexOf(nomineeName);
  if (!cat || nomIdx === -1) return null;
  const nomCode = String(nomIdx + 1).padStart(2, "0");
  return `${AWARD_CODE_PREFIX}${cat.number}_${nomCode}`;
}

export function parseAwardVoteCode(code: string): {
  categoryId: string;
  nomineeName: string;
} | null {
  if (!code.startsWith(AWARD_CODE_PREFIX)) return null;
  const parts = code.replace(AWARD_CODE_PREFIX, "").split("_");
  if (parts.length !== 2) return null;
  const [catNumber, nomNumStr] = parts;
  const cat = AWARD_CATEGORIES.find((c) => c.number === catNumber);
  const nomIdx = parseInt(nomNumStr, 10) - 1;
  if (!cat || isNaN(nomIdx) || nomIdx < 0 || nomIdx >= AWARD_NOMINEES.length) {
    return null;
  }
  return {
    categoryId: cat.id,
    nomineeName: AWARD_NOMINEES[nomIdx],
  };
}
