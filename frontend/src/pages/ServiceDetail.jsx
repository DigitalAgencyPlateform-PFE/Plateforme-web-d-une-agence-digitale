import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowUpRight, Rocket,
  Code, Globe, Paintbrush, Smartphone, Megaphone,
  Database, Cloud, Shield, Layout,
  Palette, Code2, Search, Sparkles,
} from "lucide-react";
import api from "../utils/api.js";

/* ── Icon mapping ── */
const ICONS = {
  Code, Globe, Paintbrush, Smartphone, Megaphone,
  Database, Cloud, Shield, Rocket, Layout,
  Palette, Code2, Search, Sparkles,
};

const getIcon = (name, size = 28) => {
  const Icon = ICONS[name] || Rocket;
  return <Icon size={size} />;
};

export default function ServiceDetail() {
  const { slug } = useParams();
  const { i18n } = useTranslation();
  const lang = i18n.language === "fr" ? "fr" : "en";

  const [s, setS]               = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]       = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setError(false);
    setImgError(false);
    api.get(`/services/${slug}`)
      .then((r) => setS(r.data))
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, [slug]);

  /* ── SKELETON ── */
  if (isLoading) {
    return (
      <section className="section">
        <div className="container-x max-w-4xl animate-pulse">
          <div className="h-4 w-32 bg-peach rounded-full mb-10" />
          <div className="w-full rounded-3xl bg-peach mb-10" style={{ aspectRatio: "16/9" }} />
          <div className="flex items-center gap-5 mb-6">
            <div className="w-16 h-16 bg-peach rounded-2xl" />
            <div className="h-14 w-72 bg-peach rounded-2xl" />
          </div>
          <div className="space-y-3">
            <div className="h-5 w-full bg-peach rounded-lg" />
            <div className="h-5 w-4/5 bg-peach rounded-lg" />
            <div className="h-5 w-3/4 bg-peach rounded-lg" />
          </div>
          <div className="mt-12 h-40 bg-peach rounded-3xl" />
        </div>
      </section>
    );
  }

  /* ── ERROR / NOT FOUND ── */
  if (error || !s) {
    return (
      <section className="section">
        <div className="container-x max-w-4xl">
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-peach rounded-2xl flex items-center justify-center mb-4">
              <Rocket size={28} className="text-accent" />
            </div>
            <h2 className="font-display text-2xl font-bold text-ink mb-2">
              {lang === "fr" ? "Service introuvable" : "Service not found"}
            </h2>
            <p className="text-ink/60 text-sm mb-6">
              {lang === "fr"
                ? "Ce service n'existe pas ou a été supprimé."
                : "This service doesn't exist or has been removed."}
            </p>
            <Link
              to="/services"
              className="px-5 py-2.5 bg-accent text-white rounded-xl hover:bg-accent-light transition-all font-semibold text-sm"
            >
              {lang === "fr" ? "Voir tous les services" : "See all services"}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const title       = lang === "fr" ? s.title_fr       : s.title_en;
  const excerpt     = lang === "fr" ? s.excerpt_fr     : s.excerpt_en;
  const description = lang === "fr" ? s.description_fr : s.description_en;

  return (
    <section className="section">
      <div className="container-x max-w-4xl">

        {/* ── COVER IMAGE — rendu pro ── */}
        {s.image_url && !imgError && (
          <div className="mb-10">
            <div
              className="rounded-2xl overflow-hidden shadow-lg bg-ink/5 w-full"
              style={{ height: "340px" }}
            >
              <img
                src={s.image_url}
                alt={title}
                onError={() => setImgError(true)}
                style={{
                  width:          "100%",
                  height:         "100%",
                  objectFit:      "cover",
                  objectPosition: "center",
                  display:        "block",
                }}
              />
            </div>
          </div>
        )}

        {/* ── HEADER ── */}
        <div className="flex items-start gap-5 flex-wrap">
          <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center text-accent flex-shrink-0 mt-1">
            {getIcon(s.icon, 28)}
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="font-display text-4xl md:text-6xl font-bold text-ink leading-tight">
              {title}
            </h1>
            <div className="flex items-center gap-3 mt-3 flex-wrap">
              {!s.active && (
                <span className="text-xs text-ink/40 italic bg-cream-dark px-3 py-1.5 rounded-full">
                  {lang === "fr" ? "Temporairement indisponible" : "Temporarily unavailable"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── EXCERPT ── */}
        {excerpt && (
          <p className="text-xl text-ink/70 mt-8 leading-relaxed border-l-4 border-accent/30 pl-5">
            {excerpt}
          </p>
        )}

        {/* ── DESCRIPTION ── */}
        {description && (
          <div className="mt-10 p-8 bg-cream-dark rounded-3xl">
            <p className="text-ink/80 leading-relaxed whitespace-pre-wrap text-base md:text-lg">
              {description}
            </p>
          </div>
        )}

        {/* ── CTA BLOCK ── */}
        <div className="mt-12 bg-peach rounded-3xl p-8 md:p-10 flex justify-between items-center flex-wrap gap-6 hover:shadow-lg transition-shadow">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent mb-2">
              {lang === "fr" ? "Intéressé ?" : "Interested?"}
            </p>
            <p className="font-display text-2xl md:text-3xl font-bold text-ink leading-snug">
              {lang === "fr"
                ? "Obtenez un devis personnalisé"
                : "Get a personalized quote"}
            </p>
            <p className="text-sm text-ink/60 mt-2">
              {lang === "fr"
                ? "Réponse sous 24h · Estimation gratuite"
                : "Response within 24h · Free estimate"}
            </p>
          </div>
          <Link
            to="/quote"
            className="flex items-center gap-2 px-6 py-3.5 bg-accent hover:bg-accent-light
              text-white font-semibold rounded-2xl shadow-lg shadow-accent/30
              transition-all hover:shadow-xl hover:-translate-y-0.5 whitespace-nowrap"
          >
            {lang === "fr" ? "Demander un devis" : "Request a quote"}
            <ArrowUpRight size={16} />
          </Link>
        </div>

        {/* ── CONTACT LINE ── */}
        <p className="mt-6 text-center text-sm text-ink/50">
          {lang === "fr" ? "Des questions ? " : "Any questions? "}
          <Link to="/contact" className="text-accent hover:underline font-medium">
            {lang === "fr" ? "Contactez-nous" : "Contact us"}
          </Link>
        </p>

      </div>
    </section>
  );
}