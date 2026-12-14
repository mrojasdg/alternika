"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  X,
  ArrowUpRight,
  Play
} from "lucide-react";

export interface PortfolioItem {
  id: string;
  src: string;
  muxPlaybackId?: string;
  title: string;
  category: string;
  tag: string;
  description: string;
  width: number;
  height: number;
}

export const PORTFOLIO_GALLERY: PortfolioItem[] = [
  {
    id: "activacion-btl-nike",
    src: "/portafolio/Activacion-BTL-Nike.webp",
    title: "Activación BTL Nike Running",
    category: "Espacios & BTL",
    tag: "Activación BTL",
    description: "Diseño de pasillo interactivo de velocidad y gráfica de gran formato para activación deportiva Nike Running.",
    width: 1000,
    height: 563
  },
  {
    id: "branding-hospital-del-angel",
    src: "/portafolio/Branding-Hospital-del-Angel.webp",
    title: "Identidad & Aplicaciones Hospital del Ángel",
    category: "Branding",
    tag: "Identidad Corporativa",
    description: "Diseño de logotipo, señalética tridimensional en recepción y papelería institucional para Hospital del Ángel.",
    width: 1024,
    height: 576
  },
  {
    id: "stand-baker-mckenzie",
    src: "/portafolio/Stand-Baker-McKenzie.webp",
    title: "Diseño de Stand Baker McKenzie",
    category: "Espacios & BTL",
    tag: "Diseño de Stand",
    description: "Diseño arquitectónico, iluminación LED y señalética corporativa para stand de exposición de Baker McKenzie.",
    width: 1024,
    height: 768
  },
  {
    id: "branding-tarjetas-viamedia",
    src: "/portafolio/Branding-Tarjetas-ViaMedia.webp",
    title: "Identidad & Tarjetas Corporativas VIA media",
    category: "Branding",
    tag: "Papelería Corporativa",
    description: "Diseño de tarjetas de presentación premium sobre papel negro texturizado con detalles geométricos en relieve para VIA media.",
    width: 1024,
    height: 768
  },
  {
    id: "stand-imbera-abastur",
    src: "/portafolio/Stand-Imbera-Abastur.webp",
    title: "Diseño de Stand Imbera · Abastur",
    category: "Espacios & BTL",
    tag: "Diseño de Stand",
    description: "Diseño arquitectónico, gráfica iluminada y dirección visual del pabellón Imbera y Repare para expo Abastur.",
    width: 1024,
    height: 576
  },
  {
    id: "stand-dlg-medic",
    src: "/portafolio/Stand-DLG-Medic.webp",
    title: "Diseño de Stand DLG Medic",
    category: "Espacios & BTL",
    tag: "Diseño de Stand",
    description: "Propuesta de stand modular corporativo con exhibidores curvos e identidad visual para DLG Medic Salud y Confort.",
    width: 1024,
    height: 768
  },
  {
    id: "anuncio-revista-walworth",
    src: "/portafolio/Anuncio-Revista-Walworth.webp",
    title: "Anuncio de Revista Grupo Walworth",
    category: "Editorial",
    tag: "Publicidad Impresa",
    description: "Diseño de inserción publicitaria a página completa en revista industrial con render 3D de válvula y simulación de fluidos.",
    width: 1024,
    height: 768
  },
  {
    id: "branding-papeleria-idecco",
    src: "/portafolio/Branding-Papeleria-IDECCO.webp",
    title: "Identidad Corporativa & Papelería IDECCO",
    category: "Branding",
    tag: "Identidad Corporativa",
    description: "Desarrollo de marca, tarjetas de presentación, libretas y papelería institucional para IDECCO.",
    width: 1024,
    height: 768
  },
  {
    id: "catalogo-ferbel-vehiculos",
    src: "/portafolio/Catalogo-Ferbel-Vehiculos.webp",
    title: "Catálogo Ferbel Vehículos Especializados",
    category: "Editorial",
    tag: "Diseño Editorial",
    description: "Maquetación y diseño de catálogo corporativo para vehículos especializados, ambulancias y blindaje Ferbel.",
    width: 1024,
    height: 768
  },
  {
    id: "branding-floral-design",
    src: "/portafolio/Branding-Floral-Design.webp",
    title: "Identidad & Logotipo Floral Design",
    category: "Branding",
    tag: "Logotipo & Aplicaciones",
    description: "Diseño de logotipo orgánico y etiquetas artesanales sobre papel texturizado para marca floral.",
    width: 1024,
    height: 576
  },
  {
    id: "stand-corona-extra",
    src: "/portafolio/Stand-Corona-Extra.webp",
    title: "Stand Experiencial & Lounge Corona Extra",
    category: "Espacios & BTL",
    tag: "Activación BTL & Stand",
    description: "Diseño arquitectónico y ambientación de pabellón comercial en madera con barra lounge para Corona Extra.",
    width: 1024,
    height: 768
  },
  {
    id: "stand-rayban-neverhide",
    src: "/portafolio/Stand-RayBan-NeverHide.webp",
    title: "Stand BTL Ray-Ban Never Hide",
    category: "Espacios & BTL",
    tag: "Activación BTL & Stand",
    description: "Diseño y producción de módulo promocional en centro comercial con exhibidores y cabina DJ para Ray-Ban.",
    width: 1024,
    height: 768
  },
  {
    id: "rotulacion-unidad-movil-salud",
    src: "/portafolio/Rotulacion-Unidad-Movil-Salud.webp",
    title: "Rotulación Unidad Móvil Mastográfica",
    category: "Publicidad",
    tag: "Rotulación Vehicular",
    description: "Diseño gráfico y rotulación integral de gran formato para unidad médica móvil de atención mastográfica.",
    width: 968,
    height: 726
  },
  {
    id: "valla-telcel-samsung-f300",
    src: "/portafolio/Valla-Telcel-Samsung-F300.webp",
    title: "Valla Exterior Telcel · Samsung F300 Hot",
    category: "Espacios & BTL",
    tag: "Publicidad Exterior (OOH)",
    description: "Diseño de campaña exterior en valla publicitaria de gran formato para Telcel y Samsung Mobile.",
    width: 1000,
    height: 750
  },
  {
    id: "branding-1",
    src: "/portafolio/branding-1.webp",
    title: "Identidad Corporativa & Manual de Marca",
    category: "Branding",
    tag: "Manual Normativo",
    description: "Construcción de logotipo, retícula de construcción, paleta de color y lineamientos normativos.",
    width: 1600,
    height: 1215
  },
  {
    id: "branding-2",
    src: "/portafolio/Branding-2.webp",
    title: "Sistema de Identidad & Papelería",
    category: "Branding",
    tag: "Papelería Corporativa",
    description: "Estandarización de aplicaciones de marca, papelería institucional y elementos de presentación.",
    width: 1250,
    height: 764
  },
  {
    id: "branding-3",
    src: "/portafolio/Branding-3.webp",
    title: "Arquitectura de Marca & Logotipo",
    category: "Branding",
    tag: "Identidad Visual",
    description: "Conceptualización tipográfica y gráfica para posicionamiento y distinción en el mercado.",
    width: 1447,
    height: 1312
  },
  {
    id: "logo-yogurthyfrutas",
    src: "/portafolio/Logo-Yogurthyfrutas.webp",
    title: "Diseño de Logotipo Yogurt & Frutas",
    category: "Branding",
    tag: "Identidad de Marca",
    description: "Logotipo moderno y fresco diseñado para el sector de alimentos saludables y lácteos.",
    width: 1000,
    height: 558
  },
  {
    id: "diseno-catalogos",
    src: "/portafolio/Diseno-Catalogos.webp",
    title: "Diseño de Catálogo Industrial",
    category: "Editorial",
    tag: "Diseño Editorial",
    description: "Maquetación y diagramación de catálogo corporativo para línea de productos industriales.",
    width: 840,
    height: 600
  },
  {
    id: "diseno-gafetes",
    src: "/portafolio/Diseno-Gafetes.webp",
    title: "Bías · Diseño de Gafete Institucional",
    category: "Editorial",
    tag: "Identidad Institucional",
    description: "Credenciales corporativas con código de seguridad y diseño normativo para personal de Bías.",
    width: 900,
    height: 675
  },
  {
    id: "redes-sociales1",
    src: "/portafolio/redes-sociales1.webp",
    title: "Campaña Estratégica en Redes Sociales I",
    category: "Social Media",
    tag: "Social Media",
    description: "Parrilla de contenido visual y creatividades publicitarias para ecosistema de redes sociales.",
    width: 1500,
    height: 1500
  },
  {
    id: "redes-sociales2-jpg",
    src: "/portafolio/Redes-sociales2.webp",
    title: "Campaña Estratégica en Redes Sociales II",
    category: "Social Media",
    tag: "Social Media",
    description: "Post publicitario para pauta digital enfocado en interacción, alcance y posicionamiento de marca.",
    width: 1200,
    height: 1200
  },
  {
    id: "redes-sociales-3",
    src: "/portafolio/redes-sociales-3.webp",
    title: "Campaña Estratégica en Redes Sociales IV",
    category: "Social Media",
    tag: "Social Media",
    description: "Diseño de creatividades para anuncios pagados en Instagram y LinkedIn con enfoque comercial.",
    width: 1200,
    height: 1200
  },
  {
    id: "diseno-grafico-1",
    src: "/portafolio/Diseno-grafico-1.webp",
    title: "Diseño Gráfico & Composición Publicitaria",
    category: "Publicidad",
    tag: "Composición Gráfica",
    description: "Composición gráfica con tratamiento fotográfico, armonía cromática y balance tipográfico.",
    width: 960,
    height: 720
  },
  {
    id: "diseno-valla",
    src: "/portafolio/Diseno-Valla.webp",
    title: "Valla Publicitaria Festen · Teatro Helénico",
    category: "Espacios & BTL",
    tag: "Publicidad Exterior (OOH)",
    description: "Cartelera espectacular de gran formato con dirección de arte y máxima legibilidad para Teatro Helénico.",
    width: 1024,
    height: 635
  },
  {
    id: "diseno-y-modelado-3d",
    src: "/portafolio/Diseno-y-modelado-3d.webp",
    title: "Diseño & Modelado 3D de Producto",
    category: "Modelado 3D",
    tag: "Modelado 3D",
    description: "Modelado tridimensional técnico y render fotorrealista para exhibición de catálogo y producto.",
    width: 800,
    height: 600
  },
  {
    id: "modelado3d-1",
    src: "/portafolio/Modelado3D-1.webp",
    title: "Render Industrial & Simulación 3D",
    category: "Modelado 3D",
    tag: "Render Fotorrealista",
    description: "Visualización técnica con simulación de texturas y materiales fotorrealistas de alta fidelidad.",
    width: 800,
    height: 517
  },
  {
    id: "video-la-fontana-tx",
    src: "https://image.mux.com/8BIsG8Q8tXD5wvgLnttjNmaDM8901S8hGht02c6qWV015s/thumbnail.webp?width=800",
    muxPlaybackId: "8BIsG8Q8tXD5wvgLnttjNmaDM8901S8hGht02c6qWV015s",
    title: "La Fontana TX",
    category: "Videos",
    tag: "Video",
    description: "Producción audiovisual y video promocional de marca.",
    width: 1600,
    height: 900
  }
];

const CATEGORIES = [
  "Todos",
  "Videos",
  "Branding",
  "Social Media",
  "Modelado 3D",
  "Espacios & BTL",
  "Editorial",
  "Publicidad"
];

interface PortfolioGalleryProps {
  title?: string;
  badge?: string;
  showSectionHeader?: boolean;
}

export function PortfolioGallery({
  title = "Galería de Proyectos",
  badge = "Portafolio Gráfico",
  showSectionHeader = true
}: PortfolioGalleryProps) {
  const [galleryItems, setGalleryItems] = useState<PortfolioItem[]>(PORTFOLIO_GALLERY);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  // Randomize portfolio order on every page load / reload (client-side to avoid hydration mismatch)
  useEffect(() => {
    const shuffled = [...PORTFOLIO_GALLERY];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setGalleryItems(shuffled);
  }, []);

  const filteredGallery = selectedCategory === "Todos"
    ? galleryItems
    : galleryItems.filter((item) => item.category === selectedCategory);

  const handleNextImage = () => {
    if (activeLightboxIndex !== null && filteredGallery.length > 0) {
      setActiveLightboxIndex((prev) => ((prev ?? 0) + 1) % filteredGallery.length);
    }
  };

  const handlePrevImage = () => {
    if (activeLightboxIndex !== null && filteredGallery.length > 0) {
      setActiveLightboxIndex((prev) => ((prev ?? 0) - 1 + filteredGallery.length) % filteredGallery.length);
    }
  };

  const handleCloseLightbox = () => {
    setActiveLightboxIndex(null);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeLightboxIndex === null) return;
      if (e.key === "ArrowRight") {
        handleNextImage();
      } else if (e.key === "ArrowLeft") {
        handlePrevImage();
      } else if (e.key === "Escape") {
        handleCloseLightbox();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeLightboxIndex, filteredGallery.length]);

  // Lock page scroll when lightbox modal is open
  useEffect(() => {
    if (activeLightboxIndex !== null) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [activeLightboxIndex]);

  // Mobile swipe gestures
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;
    if (diff > 50) {
      handleNextImage();
    } else if (diff < -50) {
      handlePrevImage();
    }
    setTouchStartX(null);
  };

  const activeItem =
    activeLightboxIndex !== null ? filteredGallery[activeLightboxIndex] : null;

  // Smart responsive sizing: expands high-res & medium images cleanly up to full stage
  // while protecting smaller originals (< 650px wide) from over-pixelation
  const getLightboxFrameStyle = (item: PortfolioItem): React.CSSProperties => {
    const ratio = item.width / item.height;
    const maxDesktopPx =
      item.width >= 900
        ? 1560
        : item.width >= 700
        ? Math.round(item.width * 1.45)
        : Math.round(item.width * 1.38);

    return {
      aspectRatio: `${item.width} / ${item.height}`,
      width: `min(100%, ${maxDesktopPx}px, calc(76dvh * ${ratio.toFixed(4)}))`,
      maxHeight: "78dvh",
    };
  };

  return (
    <section className="space-y-6">
      {showSectionHeader && (
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-cyan-accent uppercase tracking-wider mb-1">
            <span className="w-2 h-2 rounded-full bg-cyan-accent" />
            <span>{badge}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white font-display">
            {title}
          </h2>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-800 -mx-1 px-1">
        {CATEGORIES.map((cat) => {
          const count = cat === "Todos"
            ? PORTFOLIO_GALLERY.length
            : PORTFOLIO_GALLERY.filter((p) => p.category === cat).length;
          return (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setActiveLightboxIndex(null);
              }}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                selectedCategory === cat
                  ? "bg-cyan-accent text-slate-950 shadow-[0_0_15px_rgba(0,240,255,0.35)]"
                  : "bg-[#081226] text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700"
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Masonry Image Grid: Pure rounded images with hover details */}
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 [column-fill:_balance]">
        {filteredGallery.map((item, idx) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.3) }}
            onClick={() => setActiveLightboxIndex(idx)}
            className="break-inside-avoid mb-4 group cursor-pointer relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800/80 hover:border-cyan-accent/60 transition-all duration-300 shadow-lg hover:shadow-[0_10px_35px_rgba(0,240,255,0.2)] block"
          >
            {item.muxPlaybackId ? (
              <div className="relative w-full aspect-video bg-slate-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.src}
                  alt={item.title}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 block"
                />
                {/* Center Play Badge for Videos */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-14 h-14 rounded-full bg-slate-950/75 border border-cyan-accent/70 text-cyan-accent backdrop-blur-md flex items-center justify-center shadow-[0_0_25px_rgba(0,240,255,0.35)] group-hover:scale-110 group-hover:bg-cyan-accent group-hover:text-slate-950 transition-all duration-300">
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  </div>
                </div>
              </div>
            ) : (
              <Image
                src={item.src}
                alt={item.title}
                width={item.width}
                height={item.height}
                className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105 block"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              />
            )}

            {/* Hover Overlay: Category badge on top, title & full-view icon on bottom right */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#020612]/90 via-[#020612]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-3.5 pointer-events-none">
              <span className="self-start text-[10px] font-mono font-bold text-cyan-accent bg-cyan-accent/15 border border-cyan-accent/30 px-2.5 py-0.5 rounded-full backdrop-blur-sm">
                {item.tag}
              </span>
              <div className="flex items-end justify-between gap-2">
                <div className="min-w-0 pr-2">
                  <h4 className="text-xs sm:text-sm font-bold text-white line-clamp-1 drop-shadow-md">
                    {item.title}
                  </h4>
                  <p className="text-[10px] text-slate-300 line-clamp-1 opacity-90">
                    {item.description}
                  </p>
                </div>
                {/* Bottom-right full icon */}
                <div className="w-8 h-8 rounded-full bg-cyan-accent text-slate-950 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(0,240,255,0.5)] group-hover:scale-110 transition-transform">
                  {item.muxPlaybackId ? (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ======================================================== */}
      {/* FULLSCREEN LIGHTBOX MODAL (Maximizes size on Desktop & Mobile) */}
      {/* ======================================================== */}
      <AnimatePresence>
        {activeLightboxIndex !== null && activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#02050f]/95 backdrop-blur-2xl flex flex-col justify-between p-2.5 sm:p-4 md:p-5 select-none overflow-hidden"
            onClick={handleCloseLightbox}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Top Bar */}
            <div
              className="w-full max-w-[96vw] mx-auto flex items-center justify-between py-1 px-1 relative z-30 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-bold text-cyan-accent bg-cyan-accent/10 border border-cyan-accent/25 px-3 py-1 rounded-full">
                  {activeLightboxIndex + 1} / {filteredGallery.length}
                </span>
                <span className="hidden sm:inline-block text-xs text-slate-400 font-medium">
                  {activeItem.category}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden md:inline-block text-[11px] text-slate-500 font-mono">
                  Usa las flechas ← → del teclado para navegar
                </span>
                <button
                  onClick={handleCloseLightbox}
                  className="w-10 h-10 rounded-full bg-slate-900/90 border border-slate-700 hover:border-cyan-accent/60 text-slate-300 hover:text-white flex items-center justify-center transition-all hover:bg-slate-800 active:scale-95 shadow-lg"
                  title="Cerrar visor (Esc)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Main Stage: Full width on mobile (side arrows hidden on xs so image goes edge-to-edge) */}
            <div
              className="relative w-full max-w-[96vw] mx-auto flex-1 flex items-center justify-between gap-2 sm:gap-4 my-1.5 min-h-0"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Prev Button (desktop/tablet) */}
              <button
                onClick={handlePrevImage}
                className="hidden sm:flex w-12 h-12 md:w-14 md:h-14 rounded-full bg-slate-950/80 border border-slate-800 hover:border-cyan-accent hover:bg-cyan-accent hover:text-slate-950 text-white items-center justify-center transition-all shrink-0 shadow-2xl active:scale-95 group z-20"
                title="Imagen anterior (Flecha izquierda)"
              >
                <ChevronLeft className="w-6 h-6 md:w-7 md:h-7 group-hover:-translate-x-0.5 transition-transform" />
              </button>

              {/* Image Container: Expands cleanly to fill available stage */}
              <div className="relative flex-1 h-full w-full flex items-center justify-center overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeItem.id}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                    className="relative flex items-center justify-center rounded-xl sm:rounded-2xl overflow-hidden shadow-[0_25px_70px_rgba(0,0,0,0.95)] border border-slate-800/80 bg-slate-950/40"
                    style={getLightboxFrameStyle(activeItem)}
                  >
                    {activeItem.muxPlaybackId ? (
                      <iframe
                        key={activeItem.muxPlaybackId}
                        src={`https://player.mux.com/${activeItem.muxPlaybackId}?autoplay=true`}
                        title={activeItem.title}
                        className="w-full h-full border-0 block bg-black"
                        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
                        allowFullScreen
                      />
                    ) : (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activeItem.src}
                          alt={activeItem.title}
                          className="w-full h-full object-contain block"
                        />
                      </>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Next Button (desktop/tablet) */}
              <button
                onClick={handleNextImage}
                className="hidden sm:flex w-12 h-12 md:w-14 md:h-14 rounded-full bg-slate-950/80 border border-slate-800 hover:border-cyan-accent hover:bg-cyan-accent hover:text-slate-950 text-white items-center justify-center transition-all shrink-0 shadow-2xl active:scale-95 group z-20"
                title="Imagen siguiente (Flecha derecha)"
              >
                <ChevronRight className="w-6 h-6 md:w-7 md:h-7 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>

            {/* Bottom Caption Bar: Compact & without 'Abrir original' button */}
            <div
              className="w-full max-w-3xl mx-auto bg-[#081226]/95 border border-[#142a59] rounded-2xl p-3 sm:p-4 shadow-2xl backdrop-blur-xl relative z-20 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-accent bg-cyan-accent/10 px-2 py-0.5 rounded-full border border-cyan-accent/20">
                      {activeItem.tag}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">
                      {activeItem.category}
                    </span>
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-white font-display">
                    {activeItem.title}
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-2xl line-clamp-1 sm:line-clamp-2">
                    {activeItem.description}
                  </p>
                </div>

                {/* Mobile Next/Prev helpers */}
                <div className="flex sm:hidden items-center gap-2 w-full pt-1">
                  <button
                    onClick={handlePrevImage}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 active:scale-95 flex items-center justify-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" /> Anterior
                  </button>
                  <button
                    onClick={handleNextImage}
                    className="flex-1 py-2 px-3 rounded-xl bg-cyan-accent text-slate-950 text-xs font-bold active:scale-95 flex items-center justify-center gap-1 shadow-sm"
                  >
                    Siguiente <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
