import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, ExternalLink } from "lucide-react";
import api from "../utils/api.js";

export default function Portfolio() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "fr" ? "fr" : "en";

  const [items, setItems]         = useState([]);
  const [filtered, setFiltered]   = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState(false);

  useEffect(() => {
    setIsLoading(true);
    api.get("/portfolio")
      .then((r) => {
        setItems(r.data);
        setFiltered(r.data);
      })
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, []);

  /* ── CATEGORIES ── */
  const categories = ["all", ...Array.from(new Set(items.map((p) => p.category).filter(Boolean)))];

  const filterBy = (cat) => {
    setActiveCategory(cat);
    setFiltered(cat === "all" ? items : items.filter((p) => p.category === cat));
  };

  /* ── SKELETON ── */
  if (isLoading) {
    return (
      <section className="section">
        <div className="container-x">
          <div className="text-center mb-16 animate-pulse">
            <div className="h-6 w-24 bg-peach rounded-full mx-auto mb-4" />
            <div className="h-14 w-64 bg-peach rounded-2xl mx-auto" />
          </div>
          <div className="flex gap-2 justify-center mb-10 animate-pulse">
            {[1,2,3,4].map((i) => <div key={i} className="h-8 w-24 bg-peach rounded-full" />)}
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-[4/3] rounded-3xl bg-peach animate-pulse" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  /* ── ERROR ── */
  if (error) {
    return (
      <section className="section">
        <div className="container-x flex flex-col items-center justify-center py-32 text-center">
          <div className="w-16 h-16 bg-peach rounded-2xl flex items-center justify-center mb-4">
            <Image size={28} className="text-accent" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink mb-2">
            {lang === "fr" ? "Impossible de charger les projets" : "Failed to load projects"}
          </h2>
          <p className="text-ink/60 text-sm">
            {lang === "fr" ? "Veuillez réessayer plus tard." : "Please try again later."}
          </p>
        </div>
      </section>
    );
  }

  /* ── EMPTY ── */
  if (items.length === 0) {
    return (
      <section className="section">
        <div className="container-x">
          <div className="text-center mb-16">
            <span className="chip">{t("portfolio.tagline")}</span>
            <h1 className="display-xxl text-5xl md:text-7xl mt-4">{t("portfolio.title")}</h1>
          </div>
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-peach rounded-2xl flex items-center justify-center mb-4">
              <Image size={28} className="text-accent" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink mb-2">
              {lang === "fr" ? "Aucun projet pour le moment" : "No projects yet"}
            </h3>
            <p className="text-ink/60 text-sm">
              {lang === "fr" ? "Revenez bientôt !" : "Come back soon!"}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container-x">

        {/* ── HEADER ── */}
        <div className="text-center mb-12">
          <span className="chip">{t("portfolio.tagline")}</span>
          <h1 className="display-xxl text-5xl md:text-7xl mt-4">{t("portfolio.title")}</h1>
        </div>

        {/* ── CATEGORY FILTER ── */}
        {categories.length > 2 && (
          <div className="flex flex-wrap gap-2 justify-center mb-12">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => filterBy(cat)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                  activeCategory === cat
                    ? "bg-accent text-white shadow-md shadow-accent/30"
                    : "bg-peach text-ink/70 hover:bg-accent/10 hover:text-accent"
                }`}
              >
                {cat === "all"
                  ? lang === "fr" ? "Tous" : "All"
                  : cat}
              </button>
            ))}
          </div>
        )}

        {/* ── GRID ── */}
        <div className="grid md:grid-cols-2 gap-6">
          {filtered.map((p, i) => {
            /* First item takes full width */
            const isFeatured = i === 0 && filtered.length > 2;
            return (
              <div
                key={p.id}
                className={`group relative rounded-3xl overflow-hidden bg-peach ${
                  isFeatured ? "md:col-span-2 aspect-[16/7]" : "aspect-[4/3]"
                }`}
              >
                {/* Image */}
                {p.cover_url ? (
                  <img
                    src={p.cover_url}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
                    onError={(e) => { e.target.style.display = "none"; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Image size={48} className="text-accent/30" />
                  </div>
                )}

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />

                {/* Content */}
                <div className="absolute inset-0 flex items-end p-8">
                  <div className="flex items-end justify-between w-full gap-4">
                    <div className="text-cream">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-semibold uppercase tracking-widest text-cream/70 bg-white/10 px-2.5 py-1 rounded-full backdrop-blur-sm">
                          {p.category}
                        </span>
                        <span className="text-xs text-cream/50">·</span>
                        <span className="text-xs text-cream/60">{p.client}</span>
                        <span className="text-xs text-cream/50">·</span>
                        <span className="text-xs text-cream/60">{p.year}</span>
                      </div>
                      <h3 className={`font-display font-bold leading-tight ${isFeatured ? "text-4xl" : "text-2xl"}`}>
                        {p.title}
                      </h3>
                    </div>

                    {/* External link button */}
                    {p.url && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="flex-shrink-0 w-10 h-10 rounded-xl bg-white/15 hover:bg-accent backdrop-blur-sm flex items-center justify-center text-cream transition-all opacity-0 group-hover:opacity-100 hover:scale-105"
                        title={lang === "fr" ? "Voir le projet" : "View project"}
                      >
                        <ExternalLink size={16} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── EMPTY FILTER RESULT ── */}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-ink/50 text-sm">
              {lang === "fr" ? "Aucun projet dans cette catégorie." : "No projects in this category."}
            </p>
            <button
              onClick={() => filterBy("all")}
              className="mt-4 px-4 py-2 bg-accent text-white rounded-xl text-sm font-semibold hover:bg-accent-light transition-all"
            >
              {lang === "fr" ? "Voir tous" : "See all"}
            </button>
          </div>
        )}

      </div>
    </section>
  );
}