export interface AwardCategory {
  id: string;
  number: string;
  title: string;
  tagline: string;
  emoji: string;
}

export const AWARD_CATEGORIES: AwardCategory[] = [
  {
    id: "mas-fiestero",
    number: "01",
    title: "El/La más fiester@ del 2026",
    tagline:
      "El alma de la posada, el primero en encender el ambiente y el último en despedirse.",
    emoji: "🪩",
  },
  {
    id: "mas-te-x-8",
    number: "02",
    title: "El/La más Té x $8 del 2026",
    tagline:
      "Maestro oficial del brindis, las mezclas legendarias y la buena copa en cada reunión.",
    emoji: "🥂",
  },
  {
    id: "mas-fit",
    number: "03",
    title: "El/La más fit del 2026",
    tagline:
      "Disciplina, entrenamiento y constancia de acero incluso frente a los tamales y el ponche.",
    emoji: "💪",
  },
  {
    id: "desaparecido-del-ano",
    number: "04",
    title: "El/La desaparecid@ del año 2026",
    tagline:
      "Misterio familiar del año: pocos lo ven en el calendario, pero todos lo celebran cuando llega.",
    emoji: "👻",
  },
  {
    id: "chef-estrella",
    number: "05",
    title: "El/La chef estrella del 2026",
    tagline:
      "Sazón indiscutible, platillos memorables y la persona a la que siempre le piden repetir.",
    emoji: "👨‍🍳",
  },
  {
    id: "mas-dramatico",
    number: "06",
    title: "El/La más dramátic@ del 2026",
    tagline:
      "Actuación digna de estatuilla dorada en cada historia, anécdota o reacción familiar.",
    emoji: "🎭",
  },
  {
    id: "mas-grinch",
    number: "07",
    title: "El/La más grinch del 2026",
    tagline:
      "Se resiste a los villancicos y las fotos grupales, pero en el fondo ama la posada.",
    emoji: "🎄",
  },
  {
    id: "paty-chapoy-pedrito-sola",
    number: "08",
    title: "El/La más Paty Chapoy / Pedrito Sola del 2026",
    tagline:
      "Siempre con la exclusiva del día, el chisme en vivo y el comentario más esperado.",
    emoji: "🎙️",
  },
  {
    id: "mas-soltero",
    number: "09",
    title: "El/La más solter@ del 2026",
    tagline:
      "Libre, cotizad@ y disfrutando al máximo la soltería sin rendir cuentas a nadie.",
    emoji: "✨",
  },
  {
    id: "mas-madrugador",
    number: "10",
    title: "El/La más madrugador del 2026",
    tagline:
      "Cuando la fiesta apenas termina, ya está despierto, fresco y con café en mano.",
    emoji: "🌅",
  },
];
