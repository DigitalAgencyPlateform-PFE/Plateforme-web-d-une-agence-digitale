// =====================================================
// Nova Digital — pages/About.jsx  (v10)
// =====================================================

import { useEffect, useState, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Target, Lightbulb, Heart, Zap, Award, Users,
  Linkedin, Instagram, Facebook,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import api from "../utils/api.js";

// ── Valeurs ─────────────────────────────────────────────────────────────────
const VALUES = [
  {
    icon: Target,
    title_fr: "Excellence",
    title_en: "Excellence",
    text_fr: "Chaque projet est livré avec une rigueur absolue. Nous ne faisons aucun compromis sur la qualité.",
    text_en: "Every project is delivered with absolute rigor. We make no compromise on quality.",
  },
  {
    icon: Lightbulb,
    title_fr: "Innovation",
    title_en: "Innovation",
    text_fr: "Nous adoptons les dernières technologies pour offrir des solutions modernes et durables.",
    text_en: "We adopt the latest technologies to deliver modern and lasting solutions.",
  },
  {
    icon: Heart,
    title_fr: "Passion",
    title_en: "Passion",
    text_fr: "Le digital est notre métier et notre passion — cela se voit dans chaque détail.",
    text_en: "Digital is our craft and our passion — it shows in every detail we produce.",
  },
  {
    icon: Zap,
    title_fr: "Réactivité",
    title_en: "Reactivity",
    text_fr: "Délais respectés, réponses rapides. Votre temps est précieux, nous le savons.",
    text_en: "Deadlines met, quick replies. Your time is precious, and we know it.",
  },
  {
    icon: Users,
    title_fr: "Collaboration",
    title_en: "Collaboration",
    text_fr: "Nous travaillons main dans la main avec nos clients, en toute transparence.",
    text_en: "We work hand in hand with our clients, with full transparency.",
  },
  {
    icon: Award,
    title_fr: "Résultats",
    title_en: "Results",
    text_fr: "Notre succès se mesure au vôtre. Chaque décision est orientée vers votre croissance.",
    text_en: "Our success is measured by yours. Every decision is driven by your growth.",
  },
];

// ── Palettes arche ───────────────────────────────────────────────────────────
const ARCH_COLORS = [
  { bg: "#FEF3E2", border: "#F0C060" },
  { bg: "#DAEEFF", border: "#90C4EE" },
  { bg: "#FCE4F3", border: "#E8A0D4" },
  { bg: "#DFF5E8", border: "#80C89A" },
  { bg: "#EDE4FF", border: "#A98AE8" },
  { bg: "#FFE8E2", border: "#EDA090" },
];

// ── Constantes carousel ──────────────────────────────────────────────────────
const CARD_W    = 290;
const GAP       = 28;
const CARD_STEP = CARD_W + GAP;

function getVisible() {
  if (typeof window === "undefined") return 3;
  if (window.innerWidth < 640)  return 1;
  if (window.innerWidth < 1000) return 2;
  return 3;
}

// ── Composant principal ──────────────────────────────────────────────────────
export default function About() {
  const { i18n } = useTranslation();
  const lang = i18n.language === "fr" ? "fr" : "en";

  const [team, setTeam]                 = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visible, setVisible]           = useState(getVisible());

  useEffect(() => {
    api.get("/team").then((r) => setTeam(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const onResize = () => { setVisible(getVisible()); setCurrentIndex(0); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const touchStartX = useRef(null);
  const onTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
  const onTouchEnd   = (e) => {
    if (touchStartX.current === null) return;
    const dx = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(dx) > 40) slide(dx > 0 ? 1 : -1);
    touchStartX.current = null;
  };

  const maxIndex = Math.max(0, team.length - visible);
  const canPrev  = currentIndex > 0;
  const canNext  = currentIndex < maxIndex;

  const slide = useCallback(
    (dir) => setCurrentIndex((i) => Math.max(0, Math.min(maxIndex, i + dir))),
    [maxIndex]
  );

  return (
    <>
      {/* ══════════════════════════════════════════════════════
          SECTION 1 — Image + Texte + Valeurs
      ══════════════════════════════════════════════════════ */}
      <section className="section">
        <div className="container-x">

          <div className="grid lg:grid-cols-2 gap-16 items-center mb-16">
            <div className="rounded-3xl overflow-hidden aspect-[3/2] w-full shadow-xl shadow-ink/10">
              <img
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80"
                alt={lang === "fr" ? "Équipe Nova Digital" : "Nova Digital Team"}
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <span className="chip mb-5">
                {lang === "fr" ? "À propos de nous" : "About us"}
              </span>
              <h1 className="display-xxl text-5xl md:text-6xl mt-4 mb-6 text-ink">
                {lang === "fr"
                  ? "L'agence qui fait la différence"
                  : "The agency that makes the difference"}
              </h1>
              <p className="text-ink/70 text-lg leading-relaxed mb-5">
                {lang === "fr"
                  ? "Nova Digital est une agence digitale indépendante basée en Tunisie. Nous accompagnons les entreprises ambitieuses dans leur transformation numérique grâce à des solutions créatives, performantes et entièrement sur mesure."
                  : "Nova Digital is an independent digital agency based in Tunisia. We support ambitious businesses in their digital transformation through creative, high-performance, fully custom solutions."}
              </p>
              <p className="text-ink/70 text-lg leading-relaxed">
                {lang === "fr"
                  ? "De la startup locale à l'entreprise internationale, nous avons accompagné plus de 50 organisations avec une seule conviction : votre succès est notre réussite."
                  : "From local startups to international companies, we have supported over 50 organizations with one conviction: your success is our achievement."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 mb-8">
            <p className="text-[10.5px] font-black uppercase tracking-[0.12em] text-accent whitespace-nowrap">
              {lang === "fr" ? "Nos valeurs" : "Our values"}
            </p>
            <div className="flex-1 h-px bg-accent/20" />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {VALUES.map((v, i) => {
              const Icon = v.icon;
              return (
                <div
                  key={i}
                  className="group bg-peach rounded-2xl p-6
                    border border-transparent
                    hover:bg-ink hover:border-ink
                    hover:shadow-xl hover:shadow-ink/15
                    hover:-translate-y-0.5
                    transition-all duration-300 cursor-default"
                >
                  <div className="w-11 h-11 rounded-xl bg-ink group-hover:bg-accent
                    flex items-center justify-center mb-5
                    transition-all duration-300 group-hover:scale-105">
                    <Icon size={18} className="text-cream" />
                  </div>
                  <p className="font-bold text-base text-ink group-hover:text-white
                    transition-colors duration-300 mb-2">
                    {lang === "fr" ? v.title_fr : v.title_en}
                  </p>
                  <p className="text-ink/50 group-hover:text-white/55
                    text-sm leading-relaxed transition-colors duration-300">
                    {lang === "fr" ? v.text_fr : v.text_en}
                  </p>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          SECTION 2 — L'équipe (carousel arche)
      ══════════════════════════════════════════════════════ */}
      <section className="section bg-cream-dark">
        <div className="container-x">

          {/* ── En-tête entièrement centré ── */}
          <div className="text-center mb-12">
            <span className="chip mb-3 inline-block">
              {lang === "fr" ? "Les visages derrière Nova" : "The faces behind Nova"}
            </span>
            <h2 className="display-xxl text-4xl md:text-5xl text-ink mt-2">
              {lang === "fr" ? "Une équipe passionnée" : "A passionate team"}
            </h2>
            <p className="text-ink/60 mt-3 max-w-lg mx-auto text-sm leading-relaxed">
              {lang === "fr"
                ? "Designers, développeurs et stratèges unis par une seule ambition : votre succès."
                : "Designers, developers and strategists united by one ambition: your success."}
            </p>
          </div>

          {/* ── Contenu ── */}
          {team.length === 0 ? (
            <p className="text-center text-ink/40 py-16">
              {lang === "fr" ? "Aucun membre trouvé." : "No team member found."}
            </p>
          ) : (
            <>
              {/* ── Carousel : flèche gauche | cartes | flèche droite ── */}
              <div
                className="flex items-center gap-4"
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
              >
                {/* Flèche gauche */}
                <button
                  onClick={() => slide(-1)}
                  disabled={!canPrev}
                  aria-label={lang === "fr" ? "Précédent" : "Previous"}
                  className="w-11 h-11 rounded-full border border-ink/15 bg-cream
                    flex items-center justify-center text-ink/50 flex-shrink-0
                    hover:bg-ink hover:text-cream hover:border-ink
                    disabled:opacity-25 disabled:cursor-not-allowed
                    transition-all duration-200"
                >
                  <ChevronLeft size={18} />
                </button>

                {/* Piste des cartes */}
                <div className="flex-1 overflow-hidden">
                  <div
                    className="flex"
                    style={{
                      gap: `${GAP}px`,
                      transform: `translateX(-${currentIndex * CARD_STEP}px)`,
                      transition: "transform 0.45s cubic-bezier(0.25, 0.8, 0.25, 1)",
                      willChange: "transform",
                      paddingBottom: "12px",
                    }}
                  >
                    {team.map((m, idx) => {
                      let socials = {};
                      try {
                        socials = typeof m.socials === "string"
                          ? JSON.parse(m.socials)
                          : (m.socials || {});
                      } catch (_) {}

                      const hasSocials = socials.linkedin || socials.instagram || socials.facebook;
                      const c = ARCH_COLORS[idx % ARCH_COLORS.length];
                      const initials = m.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase();

                      return (
                        <div
                          key={m.id}
                          style={{ flex: `0 0 ${CARD_W}px`, width: `${CARD_W}px` }}
                          className="flex flex-col items-center text-center group"
                        >
                          {/* Arche photo */}
                          <div
                            className="relative w-full overflow-hidden mb-6
                              transition-transform duration-300 group-hover:-translate-y-2"
                            style={{
                              borderRadius: `${CARD_W / 2}px ${CARD_W / 2}px 20px 20px`,
                              background: c.bg,
                              border: `2px solid ${c.border}`,
                              height: `${Math.round(CARD_W * 1.2)}px`,
                            }}
                          >
                            {m.photo_url ? (
                              <img
                                src={m.photo_url}
                                alt={m.name}
                                className="absolute inset-0 w-full h-full object-cover object-top
                                  transition-transform duration-500 group-hover:scale-[1.04]"
                              />
                            ) : (
                              <div
                                className="absolute inset-0 flex items-end justify-center pb-8"
                                style={{ color: c.border }}
                              >
                                <span className="text-7xl font-black opacity-25 select-none">
                                  {initials}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Nom */}
                          <h3 className="font-display text-[19px] font-bold text-ink leading-tight mb-1">
                            {m.name}
                          </h3>

                          {/* Rôle */}
                          <p className="text-ink/50 text-sm mb-3">
                            {lang === "fr" ? m.role_fr : m.role_en}
                          </p>

                          {/* Bio */}
                          {(lang === "fr" ? m.bio_fr : m.bio_en) && (
                            <p className="text-ink/40 text-xs leading-relaxed mb-4 px-2">
                              {lang === "fr" ? m.bio_fr : m.bio_en}
                            </p>
                          )}

                          {/* Socials */}
                          {hasSocials && (
                            <div className="flex gap-2 justify-center mt-auto">
                              {socials.linkedin && (
                                <a
                                  href={socials.linkedin}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label="LinkedIn"
                                  className="w-9 h-9 rounded-full border border-ink/[0.10] bg-cream
                                    flex items-center justify-center text-ink/40
                                    hover:bg-ink hover:text-cream hover:border-ink
                                    transition-all duration-200"
                                >
                                  <Linkedin size={13} />
                                </a>
                              )}
                              {socials.instagram && (
                                <a
                                  href={socials.instagram}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label="Instagram"
                                  className="w-9 h-9 rounded-full border border-ink/[0.10] bg-cream
                                    flex items-center justify-center text-ink/40
                                    hover:bg-ink hover:text-cream hover:border-ink
                                    transition-all duration-200"
                                >
                                  <Instagram size={13} />
                                </a>
                              )}
                              {socials.facebook && (
                                <a
                                  href={socials.facebook}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label="Facebook"
                                  className="w-9 h-9 rounded-full border border-ink/[0.10] bg-cream
                                    flex items-center justify-center text-ink/40
                                    hover:bg-ink hover:text-cream hover:border-ink
                                    transition-all duration-200"
                                >
                                  <Facebook size={13} />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Flèche droite */}
                <button
                  onClick={() => slide(1)}
                  disabled={!canNext}
                  aria-label={lang === "fr" ? "Suivant" : "Next"}
                  className="w-11 h-11 rounded-full border border-ink/15 bg-cream
                    flex items-center justify-center text-ink/50 flex-shrink-0
                    hover:bg-ink hover:text-cream hover:border-ink
                    disabled:opacity-25 disabled:cursor-not-allowed
                    transition-all duration-200"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              {/* Dots */}
              {team.length > visible && (
                <div className="flex justify-center gap-1.5 mt-8" role="tablist">
                  {Array.from({ length: maxIndex + 1 }).map((_, i) => (
                    <button
                      key={i}
                      role="tab"
                      aria-selected={i === currentIndex}
                      aria-label={`Position ${i + 1}`}
                      onClick={() => setCurrentIndex(i)}
                      className={[
                        "h-1.5 rounded-full transition-all duration-300",
                        i === currentIndex
                          ? "w-5 bg-ink"
                          : "w-1.5 bg-ink/20 hover:bg-ink/40",
                      ].join(" ")}
                    />
                  ))}
                </div>
              )}
            </>
          )}

        </div>
      </section>
    </>
  );
}