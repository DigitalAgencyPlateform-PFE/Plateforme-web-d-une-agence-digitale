// ============================================================
//  Nova Digital — components/SearchOverlay.jsx
//  Recherche sans filtres manuels.
//  Le type est détecté automatiquement selon la page courante :
//    /services*  → type "services"
//    /portfolio* → type "portfolio"
//    /blog*      → type "blog"
//    autres      → type "all"
// ============================================================

import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import {
  X,
  Search,
  Loader2,
  AlertCircle,
  Briefcase,
  Image,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { useSearch } from "../hooks/useSearch";

// ── Icône + couleur par type de résultat ──────────────────
const TYPE_META = {
  service:   { Icon: Briefcase, label: "Service",   color: "text-accent",      bg: "bg-accent/10"  },
  portfolio: { Icon: Image,     label: "Portfolio",  color: "text-violet-500",  bg: "bg-violet-50"  },
  blog:      { Icon: BookOpen,  label: "Article",    color: "text-emerald-500", bg: "bg-emerald-50" },
};

// ── Déduire le type selon l'URL courante ──────────────────
function usePageType() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/services"))  return "services";
  if (pathname.startsWith("/portfolio")) return "portfolio";
  if (pathname.startsWith("/blog"))      return "blog";
  return "all";
}

// ── Label contextuel affiché dans le placeholder ─────────
const PAGE_LABEL = {
  services:  "services",
  portfolio: "portfolio",
  blog:      "articles",
  all:       "le site",
};

// ── Composant principal ───────────────────────────────────
export default function SearchOverlay({ open, onClose, inputRef }) {
  const { t, i18n } = useTranslation();
  const lang     = i18n.language === "en" ? "en" : "fr";
  const pageType = usePageType();          // détection automatique

  const { query, results, total, loading, error, search, reset } =
    useSearch({ lang, type: pageType });   // ← type auto, pas de choix manuel

  // Focus à l'ouverture
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef?.current?.focus(), 60);
    } else {
      reset();
    }
  }, [open]);

  // Scroll body verrouillé
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  // Clic sur le backdrop
  const handleBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  // Placeholder contextuel
  const placeholder = `Rechercher dans ${PAGE_LABEL[pageType]}…`;

  return (
    <div
      onClick={handleBackdrop}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-start pt-28 px-6
        bg-cream/97 backdrop-blur-xl transition-opacity duration-300
        ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
    >
      {/* Bouton fermer — identique à l'original */}
      <button
        onClick={onClose}
        className="absolute top-6 right-8 w-11 h-11 rounded-full border border-ink/10
          flex items-center justify-center text-ink hover:bg-ink/10 transition"
      >
        <X size={18} />
      </button>

      {/* Label */}
      <p className="text-[11px] font-semibold tracking-[0.15em] uppercase text-ink/40 mb-7">
        {t("search.label", "Recherche")}
      </p>

      {/* Barre de saisie — identique à l'original */}
      <div className="w-full max-w-2xl flex items-center gap-4 border-b-2 border-ink pb-3
        focus-within:border-accent transition-colors">
        {loading
          ? <Loader2 size={22} className="text-ink/40 shrink-0 animate-spin" />
          : <Search size={22} className="text-ink/40 shrink-0" />
        }
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-transparent outline-none font-display text-3xl text-ink
            placeholder:text-ink/35 caret-accent"
        />
        {query && (
          <button
            onClick={reset}
            className="text-ink/30 hover:text-ink transition"
            aria-label="Effacer"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Aide clavier */}
      <p className="mt-6 text-xs text-ink/40 tracking-wide">
        Appuyez sur{" "}
        <kbd className="bg-ink/10 rounded px-1.5 py-0.5 font-mono text-[11px]">Échap</kbd>{" "}
        pour fermer
      </p>

      {/* ── Résultats ─────────────────────────────────────── */}
      <div className="w-full max-w-2xl mt-8 flex-1 overflow-y-auto">

        {/* Aucun résultat */}
        {!loading && query.length >= 2 && results.length === 0 && !error && (
          <p className="text-center text-sm text-ink/35 mt-4">
            Aucun résultat pour «&nbsp;{query}&nbsp;»
          </p>
        )}

        {/* Erreur */}
        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm mt-4">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Liste */}
        {results.length > 0 && (
          <>
            <p className="text-xs text-ink/30 mb-4">
              {total} résultat{total > 1 ? "s" : ""} pour «&nbsp;{query}&nbsp;»
            </p>
            <ul className="space-y-2">
              {results.map((item) => {
                const meta = TYPE_META[item.type];
                const Icon = meta.Icon;
                return (
                  <li key={`${item.type}-${item.id}`}>
                    <Link
                      to={item.slug}
                      onClick={onClose}
                      className="flex items-start gap-4 p-4 rounded-xl
                        hover:bg-ink/4 transition group"
                    >
                      {/* Thumbnail ou icône */}
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.title}
                          className="w-12 h-12 rounded-lg object-cover shrink-0"
                        />
                      ) : (
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center
                          shrink-0 ${meta.bg}`}>
                          <Icon size={20} className={meta.color} />
                        </div>
                      )}

                      {/* Texte */}
                      <div className="flex-1 min-w-0">
                        <span className={`text-[10px] font-bold tracking-widest uppercase ${meta.color}`}>
                          {meta.label}
                        </span>
                        <p className="text-sm font-semibold text-ink truncate
                          group-hover:text-accent transition mt-0.5">
                          {item.title}
                        </p>
                        {item.excerpt && (
                          <p className="text-xs text-ink/45 mt-0.5 line-clamp-2 leading-relaxed">
                            {item.excerpt}
                          </p>
                        )}
                      </div>

                      <ArrowRight
                        size={15}
                        className="text-ink/20 group-hover:text-accent
                          group-hover:translate-x-1 transition-all shrink-0 mt-3"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}