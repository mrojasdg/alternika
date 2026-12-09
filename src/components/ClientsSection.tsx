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
    sizeClass: "h-7 sm:h-10 md:h-11",
  },
  {
    name: "Nike",
    src: "/img/clientes/nike-logo.svg",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-7 sm:h-9 md:h-10",
  },
  {
    name: "Ray-Ban",
    src: "/img/clientes/ray-ban-logo-png_seeklogo-116048.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-12 sm:h-14 md:h-16",
  },
  {
    name: "Corona Extra",
    src: "/img/clientes/corona-extra-1-logo-png-transparent.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-12 sm:h-16 md:h-20",
  },
  {
    name: "Telcel",
    src: "/img/clientes/Telcel_logo.svg.webp",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-6 sm:h-8 md:h-9",
  },
  {
    name: "FedEx",
    src: "/img/clientes/Fedex-logo.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-8 sm:h-11 md:h-12",
  },
  {
    name: "Walworth",
    src: "/img/clientes/logo_walworth.svg",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-6 sm:h-8 md:h-9",
  },
  {
    name: "Grupo Ferbel",
    src: "/img/clientes/GrupoFerbel.avif",
    filterClass: "grayscale brightness-150 opacity-85 group-hover:opacity-100",
    sizeClass: "h-8 sm:h-11 md:h-12",
  },
  {
    name: "DLG Medic",
    src: "/img/clientes/logotipo-dlgmedic-sitioweb-280px.webp",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-7 sm:h-9 md:h-10",
  },
  {
    name: "Hospital del Ángel",
    src: "/img/clientes/Hospital-del-Angel.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-8 sm:h-10 md:h-12",
  },
  {
    name: "IDECCO",
    src: "/img/clientes/iddecco.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-8 sm:h-10 md:h-12",
  },
  {
    name: "Grupo Vallas",
    src: "/img/clientes/gpo-vallas.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-7 sm:h-9 md:h-11",
  },
  {
    name: "VIA media",
    src: "/img/clientes/viamedia-logo.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-6 sm:h-8 md:h-9",
  },
  {
    name: "Satelident",
    src: "/img/clientes/satelident.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-9 sm:h-11 md:h-14",
  },
  {
    name: "Arly",
    src: "/img/clientes/logo-arly.png",
    filterClass: "brightness-0 invert opacity-85 group-hover:opacity-100",
    sizeClass: "h-8 sm:h-11 md:h-12",
  },
  {
    name: "Trickster Studio",
    src: "/img/clientes/Trickster_logo.svg",
    filterClass: "opacity-95 group-hover:opacity-100",
    sizeClass: "h-8 sm:h-11 md:h-12",
  },
];

export function ClientsSection() {
  return (
    <section className="py-14 sm:py-16 md:py-24 bg-bg-dark border-t border-bg-border/60 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 md:px-12 mb-8 sm:mb-10 md:mb-12 text-center">
        <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-slate-400">
          Marcas y empresas que confían en Alternika
        </span>
      </div>

      {/* Single-line infinite logo carousel */}
      <div className="relative w-full overflow-hidden">
        {/* Soft edge fade masks (compact on mobile so logos stay clearly visible) */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 md:w-36 bg-gradient-to-r from-[#060b17] to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 md:w-36 bg-gradient-to-l from-[#060b17] to-transparent z-10" />

        <div className="animate-clients-marquee items-center py-2 sm:py-3">
          {[0, 1].map((trackIndex) => (
            <div
              key={trackIndex}
              aria-hidden={trackIndex === 1}
              className="flex items-center shrink-0 gap-10 sm:gap-16 md:gap-24 pr-10 sm:pr-16 md:pr-24"
            >
              {CLIENT_LOGOS.map((client, idx) => (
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
                    className={`${client.sizeClass} w-auto max-w-[135px] sm:max-w-[180px] md:max-w-[210px] object-contain transition-all duration-300 group-hover:scale-105 ${client.filterClass}`}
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
