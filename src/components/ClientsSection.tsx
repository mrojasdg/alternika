"use client";

interface ClientLogo {
  name: string;
  src: string;
  filterClass: string;
  sizeClass: string;
}

const CLIENT_LOGOS: ClientLogo[] = [
  {
    name: "Imbera",
    src: "/img/clientes/IMBERA_LOGOTIPO_FULL_COLOR_HORIZONTAL.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-9 sm:h-11 md:h-12",
  },
  {
    name: "FedEx",
    src: "/img/clientes/Fedex-logo.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-10 sm:h-12 md:h-14",
  },
  {
    name: "Telcel",
    src: "/img/clientes/Telcel_logo.svg.webp",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-7 sm:h-8 md:h-9",
  },
  {
    name: "Corona Extra",
    src: "/img/clientes/corona-extra-1-logo-png-transparent.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-14 sm:h-16 md:h-20",
  },
  {
    name: "Walworth",
    src: "/img/clientes/logo_walworth.svg",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-7 sm:h-8 md:h-9",
  },
  {
    name: "Grupo Ferbel",
    src: "/img/clientes/GrupoFerbel.avif",
    filterClass: "grayscale brightness-150 opacity-85 group-hover:opacity-100",
    sizeClass: "h-10 sm:h-12 md:h-14",
  },
  {
    name: "DLG Medic",
    src: "/img/clientes/logotipo-dlgmedic-sitioweb-280px.webp",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-8 sm:h-10 md:h-11",
  },
  {
    name: "Arly",
    src: "/img/clientes/logo-arly.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-10 sm:h-12 md:h-14",
  },
  {
    name: "Trickster Studio",
    src: "/img/clientes/Trickster_logo.svg",
    filterClass: "opacity-95 group-hover:opacity-100",
    sizeClass: "h-10 sm:h-12 md:h-14",
  },
];

// Repeat logos inside each half so ultra-wide screens never show a gap
const MARQUEE_HALF = [...CLIENT_LOGOS, ...CLIENT_LOGOS];

export function ClientsSection() {
  return (
    <section className="py-16 md:py-24 bg-bg-dark border-t border-bg-border/60 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-12 mb-10 md:mb-12 text-center">
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
          Marcas y empresas que confían en Alternika
        </span>
      </div>

      {/* Single-line infinite logo carousel */}
      <div className="relative w-full overflow-hidden">
        {/* Soft edge fade masks */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 md:w-40 bg-gradient-to-r from-[#060b17] to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 md:w-40 bg-gradient-to-l from-[#060b17] to-transparent z-10" />

        <div className="animate-clients-marquee items-center py-3">
          {[0, 1].map((trackIndex) => (
            <div
              key={trackIndex}
              aria-hidden={trackIndex === 1}
              className="flex items-center shrink-0 gap-14 sm:gap-20 md:gap-28 pr-14 sm:pr-20 md:pr-28"
            >
              {MARQUEE_HALF.map((client, idx) => (
                <div
                  key={`${trackIndex}-${client.name}-${idx}`}
                  className="group flex items-center justify-center shrink-0 select-none"
                  title={client.name}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={client.src}
                    alt={client.name}
                    loading="lazy"
                    className={`${client.sizeClass} w-auto max-w-[180px] sm:max-w-[220px] object-contain transition-all duration-300 group-hover:scale-105 ${client.filterClass}`}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
