import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Calendar, User, BookOpen } from "lucide-react";
import api from "../utils/api.js";

export default function BlogPost() {
  const { slug } = useParams();
  const { i18n } = useTranslation();
  const lang = i18n.language === "fr" ? "fr" : "en";

  const [p, setP]             = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]     = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setError(false);
    api.get(`/blog/${slug}`)
      .then((r) => setP(r.data))
      .catch(() => setError(true))
      .finally(() => setIsLoading(false));
  }, [slug]);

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
      <article className="section">
        <div className="container-x max-w-3xl animate-pulse">
          <div className="h-4 w-16 bg-peach rounded-full mb-8" />
          <div className="h-12 w-3/4 bg-peach rounded-2xl mb-4" />
          <div className="h-12 w-1/2 bg-peach rounded-2xl mb-6" />
          <div className="h-4 w-40 bg-peach rounded-full mb-8" />
          <div className="aspect-video w-full bg-peach rounded-3xl mb-10" />
          <div className="space-y-3">
            {[100, 90, 95, 80, 100, 70, 85].map((w, i) => (
              <div key={i} className={`h-4 bg-peach rounded-full`} style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
      </article>
    );
  }

  /* ── ERROR / NOT FOUND ── */
  if (error || !p) {
    return (
      <article className="section">
        <div className="container-x max-w-3xl">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-sm text-ink/60 hover:text-accent transition-colors mb-12"
          >
            <ArrowLeft size={15} />
            {lang === "fr" ? "Retour au blog" : "Back to blog"}
          </Link>
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-peach rounded-2xl flex items-center justify-center mb-4">
              <BookOpen size={28} className="text-accent" />
            </div>
            <h2 className="font-display text-2xl font-bold text-ink mb-2">
              {lang === "fr" ? "Article introuvable" : "Article not found"}
            </h2>
            <p className="text-ink/60 text-sm mb-6">
              {lang === "fr"
                ? "Cet article n'existe pas ou a été supprimé."
                : "This article doesn't exist or has been removed."}
            </p>
            <Link
              to="/blog"
              className="px-5 py-2.5 bg-accent text-white rounded-xl hover:bg-accent-light transition-all font-semibold text-sm"
            >
              {lang === "fr" ? "Voir tous les articles" : "See all articles"}
            </Link>
          </div>
        </div>
      </article>
    );
  }

  const title   = lang === "fr" ? p.title_fr   : p.title_en;
  const excerpt = lang === "fr" ? p.excerpt_fr  : p.excerpt_en;
  const content = lang === "fr" ? p.content_fr  : p.content_en;

  return (
    <article className="section">
      <div className="container-x max-w-3xl">

        {/* ── BACK LINK ── */}
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-sm text-ink/60 hover:text-accent transition-colors mb-12 group"
        >
          <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
          {lang === "fr" ? "Retour au blog" : "Back to blog"}
        </Link>

        {/* ── TITLE ── */}
        <h1 className="font-display text-4xl md:text-6xl font-bold text-ink leading-tight tracking-tight">
          {title}
        </h1>

        {/* ── EXCERPT ── */}
        {excerpt && (
          <p className="text-ink/60 text-lg mt-4 leading-relaxed">
            {excerpt}
          </p>
        )}

        {/* ── META ── */}
        <div className="flex flex-wrap items-center gap-4 mt-6 pt-6 border-t border-cream-dark">
          {p.author && (
            <span className="flex items-center gap-1.5 text-sm text-ink/60">
              <div className="w-7 h-7 rounded-full bg-accent/10 flex items-center justify-center">
                <User size={13} className="text-accent" />
              </div>
              {p.author}
            </span>
          )}
          {p.published_at && (
            <span className="flex items-center gap-1.5 text-sm text-ink/60">
              <Calendar size={14} />
              {formatDate(p.published_at)}
            </span>
          )}
        </div>

        {/* ── COVER IMAGE ── */}
        {p.cover_url && (
          <div className="mt-10 rounded-3xl overflow-hidden aspect-video bg-peach">
            <img
              src={p.cover_url}
              alt={title}
              className="w-full h-full object-cover"
              onError={(e) => { e.target.style.display = "none"; }}
            />
          </div>
        )}

        {/* ── CONTENT ── */}
        <div className="mt-10 text-ink/80 text-base md:text-lg leading-relaxed whitespace-pre-line space-y-4">
          {content}
        </div>

        {/* ── FOOTER ── */}
        <div className="mt-16 pt-8 border-t border-cream-dark flex items-center justify-between">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:gap-3 transition-all group"
          >
            <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
            {lang === "fr" ? "Tous les articles" : "All articles"}
          </Link>

          {p.author && (
            <span className="text-xs text-ink/40">
              {lang === "fr" ? "Rédigé par" : "Written by"} {p.author}
            </span>
          )}
        </div>

      </div>
    </article>
  );
}