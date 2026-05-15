import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen, Calendar, User, ArrowRight } from "lucide-react";
import api from "../utils/api.js";

export default function Blog() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "fr" ? "fr" : "en";

  const [posts, setPosts]     = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]     = useState(false);

  useEffect(() => {
    setIsLoading(true);
    api.get("/blog")
      .then((r) => setPosts(r.data.filter((p) => p.published)))
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, []);

  const formatDate = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  /* ── SKELETON ── */
  if (isLoading) {
    return (
      <section className="section">
        <div className="container-x">
          <div className="text-center mb-16">
            <div className="h-6 w-24 bg-peach rounded-full mx-auto mb-4 animate-pulse" />
            <div className="h-14 w-64 bg-peach rounded-2xl mx-auto animate-pulse" />
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[4/3] rounded-3xl bg-peach mb-4" />
                <div className="h-3 w-24 bg-peach rounded-full mb-3" />
                <div className="h-7 w-full bg-peach rounded-xl mb-2" />
                <div className="h-4 w-3/4 bg-peach rounded-lg" />
              </div>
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
            <BookOpen size={28} className="text-accent" />
          </div>
          <h2 className="font-display text-2xl font-bold text-ink mb-2">
            {lang === "fr" ? "Impossible de charger les articles" : "Failed to load articles"}
          </h2>
          <p className="text-ink/60 text-sm">
            {lang === "fr" ? "Veuillez réessayer plus tard." : "Please try again later."}
          </p>
        </div>
      </section>
    );
  }

  /* ── EMPTY ── */
  if (posts.length === 0) {
    return (
      <section className="section">
        <div className="container-x">
          <div className="text-center mb-16">
            <span className="chip">{t("blog.tagline")}</span>
            <h1 className="display-xxl text-5xl md:text-7xl mt-4">{t("blog.title")}</h1>
          </div>
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-peach rounded-2xl flex items-center justify-center mb-4">
              <BookOpen size={28} className="text-accent" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink mb-2">
              {lang === "fr" ? "Aucun article pour le moment" : "No articles yet"}
            </h3>
            <p className="text-ink/60 text-sm">
              {lang === "fr" ? "Revenez bientôt !" : "Come back soon!"}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const [featured, ...rest] = posts;

  return (
    <section className="section">
      <div className="container-x">

        {/* ── HEADER ── */}
        <div className="text-center mb-16">
          <span className="chip">{t("blog.tagline")}</span>
          <h1 className="display-xxl text-5xl md:text-7xl mt-4">{t("blog.title")}</h1>
        </div>

        {/* ── FEATURED POST ── */}
        <Link
          to={`/blog/${featured.slug}`}
          className="group block mb-12 rounded-3xl overflow-hidden bg-cream-dark hover:shadow-xl transition-all duration-500 hover:-translate-y-1 md:grid md:grid-cols-2"
        >
          {/* Image */}
          <div className="aspect-[4/3] md:aspect-auto overflow-hidden">
            <img
              src={featured.cover_url || "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?w=800"}
              alt={lang === "fr" ? featured.title_fr : featured.title_en}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
              onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?w=800"; }}
            />
          </div>

          {/* Content */}
          <div className="p-8 md:p-10 flex flex-col justify-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent mb-4">
              <BookOpen size={13} />
              {lang === "fr" ? "À la une" : "Featured"}
            </span>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-ink leading-tight mb-4 group-hover:text-accent transition-colors">
              {lang === "fr" ? featured.title_fr : featured.title_en}
            </h2>
            <p className="text-ink/60 text-sm leading-relaxed mb-6 line-clamp-3">
              {lang === "fr" ? featured.excerpt_fr : featured.excerpt_en}
            </p>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-xs text-ink/50">
                {featured.author && (
                  <span className="flex items-center gap-1.5">
                    <User size={12} />
                    {featured.author}
                  </span>
                )}
                {featured.published_at && (
                  <span className="flex items-center gap-1.5">
                    <Calendar size={12} />
                    {formatDate(featured.published_at)}
                  </span>
                )}
              </div>
              <span className="flex items-center gap-1 text-sm font-semibold text-accent group-hover:gap-2 transition-all">
                {lang === "fr" ? "Lire" : "Read"}
                <ArrowRight size={15} />
              </span>
            </div>
          </div>
        </Link>

        {/* ── REST OF POSTS ── */}
        {rest.length > 0 && (
          <div className="grid md:grid-cols-3 gap-8">
            {rest.map((p) => (
              <Link key={p.id} to={`/blog/${p.slug}`} className="group flex flex-col">
                {/* Thumbnail */}
                <div className="aspect-[4/3] rounded-3xl overflow-hidden bg-peach mb-5 flex-shrink-0">
                  <img
                    src={p.cover_url || "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?w=600"}
                    alt={lang === "fr" ? p.title_fr : p.title_en}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
                    onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?w=600"; }}
                  />
                </div>

                {/* Meta */}
                <div className="flex items-center gap-3 mb-2 text-xs text-ink/50">
                  {p.author && (
                    <span className="flex items-center gap-1">
                      <User size={11} />
                      {p.author}
                    </span>
                  )}
                  {p.published_at && (
                    <span className="flex items-center gap-1">
                      <Calendar size={11} />
                      {formatDate(p.published_at)}
                    </span>
                  )}
                </div>

                {/* Title */}
                <h3 className="font-display text-xl font-bold text-ink mt-1 mb-2 group-hover:text-accent transition-colors line-clamp-2 leading-snug">
                  {lang === "fr" ? p.title_fr : p.title_en}
                </h3>

                {/* Excerpt */}
                <p className="text-ink/60 text-sm leading-relaxed line-clamp-3 flex-1">
                  {lang === "fr" ? p.excerpt_fr : p.excerpt_en}
                </p>

                {/* Read more */}
                <span className="flex items-center gap-1 mt-4 text-sm font-semibold text-accent group-hover:gap-2 transition-all w-fit">
                  {lang === "fr" ? "Lire l'article" : "Read article"}
                  <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        )}

      </div>
    </section>
  );
}