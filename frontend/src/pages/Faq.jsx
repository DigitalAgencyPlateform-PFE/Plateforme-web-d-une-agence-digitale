// =====================================================
// Nova Digital — pages/Faq.jsx  (v2 — design pro)
// Page publique FAQ : recherche + accordion + catégories
// =====================================================

import { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, Search, MessageCircle, X } from "lucide-react";
import api from "../utils/api.js";

export default function Faq() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "fr" ? "fr" : "en";

  const [faqs, setFaqs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen]       = useState(null);
  const [search, setSearch]   = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  useEffect(() => {
    api.get("/faqs")
      .then((r) => setFaqs(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    return faqs
      .map((f) => f.category)
      .filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i);
  }, [faqs]);

  const filtered = useMemo(() => {
    return faqs.filter((f) => {
      const question = lang === "fr" ? f.question_fr : f.question_en;
      const answer   = lang === "fr" ? f.answer_fr   : f.answer_en;
      const matchSearch =
        !search ||
        question?.toLowerCase().includes(search.toLowerCase()) ||
        answer?.toLowerCase().includes(search.toLowerCase());
      const matchCategory =
        activeCategory === "all" || f.category === activeCategory;
      return matchSearch && matchCategory;
    });
  }, [faqs, search, activeCategory, lang]);

  const grouped = useMemo(() => {
    if (activeCategory !== "all") return { [activeCategory]: filtered };
    const groups = {};
    filtered.forEach((f) => {
      const cat = f.category || (lang === "fr" ? "Général" : "General");
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(f);
    });
    return groups;
  }, [filtered, activeCategory, lang]);

  // Compteur global pour les numéros de question (déclaré avant le return)
  let questionCounter = 0;

  return (
    <section className="section">
      <div className="container-x max-w-3xl">

        {/* ── HEADER ── */}
        <div className="text-center mb-14">
          <span className="inline-flex items-center px-4 py-1.5 rounded-full border border-accent
            text-accent text-xs font-bold uppercase tracking-widest mb-5">
            {t("faq.tagline") || "FAQ"}
          </span>
          <h1 className="font-display text-5xl md:text-6xl font-extrabold text-ink leading-tight">
            {t("faq.title") || "Questions fréquentes"}
          </h1>
          <p className="text-ink/50 mt-4 max-w-md mx-auto text-sm leading-relaxed">
            {lang === "fr"
              ? "Trouvez rapidement les réponses à vos questions sur nos services."
              : "Find answers to your questions about our services quickly."}
          </p>
        </div>

        {/* ── RECHERCHE ── */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-ink/30" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOpen(null);
            }}
            placeholder={lang === "fr" ? "Rechercher une question…" : "Search a question…"}
            className="w-full pl-12 pr-12 py-4 bg-peach border border-transparent
              rounded-2xl text-ink placeholder-ink/35 text-sm
              focus:outline-none focus:border-accent/40 focus:ring-4 focus:ring-accent/10
              transition-all duration-200"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-lg
                text-ink/30 hover:text-accent hover:bg-accent/10 transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* ── FILTRES CATÉGORIES ── */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-10">
            <CategoryButton
              active={activeCategory === "all"}
              onClick={() => setActiveCategory("all")}
            >
              {lang === "fr" ? "Toutes" : "All"}
            </CategoryButton>
            {categories.map((cat) => (
              <CategoryButton
                key={cat}
                active={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </CategoryButton>
            ))}
          </div>
        )}

        {/* ── SKELETON ── */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-peach rounded-2xl p-5 animate-pulse h-[72px]" />
            ))}
          </div>
        )}

        {/* ── RÉSULTATS VIDES ── */}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-20">
            <div className="w-14 h-14 rounded-2xl bg-peach flex items-center justify-center mx-auto mb-5">
              <MessageCircle className="w-6 h-6 text-ink/25" />
            </div>
            <p className="text-ink/40 font-medium mb-3">
              {lang === "fr" ? "Aucune question trouvée" : "No questions found"}
            </p>
            {search && (
              <button
                onClick={() => setSearch("")}
                className="text-sm text-accent font-semibold hover:underline underline-offset-2"
              >
                {lang === "fr" ? "Effacer la recherche" : "Clear search"}
              </button>
            )}
          </div>
        )}

        {/* ── ACCORDION PAR GROUPE ── */}
        {!loading &&
          Object.entries(grouped).map(([cat, items]) => {
            return (
              <div key={cat} className="mb-10">

                {/* Label de catégorie */}
                {Object.keys(grouped).length > 1 && (
                  <div className="flex items-center gap-3 mb-4 px-1">
                    <p className="text-[10.5px] font-black uppercase tracking-[0.12em] text-accent whitespace-nowrap">
                      {cat}
                    </p>
                    <div className="flex-1 h-px bg-accent/20" />
                  </div>
                )}

                <div className="space-y-2.5">
                  {items.map((f) => {
                    questionCounter += 1;
                    const num      = String(questionCounter).padStart(2, "0");
                    const question = lang === "fr" ? f.question_fr : f.question_en;
                    const answer   = lang === "fr" ? f.answer_fr   : f.answer_en;
                    const isOpen   = open === f.id;

                    return (
                      <div
                        key={f.id}
                        className={`rounded-[18px] overflow-hidden border transition-all duration-300
                          ${isOpen
                            ? "bg-ink border-white/5 shadow-2xl shadow-ink/20"
                            : "bg-peach border-transparent hover:border-ink/10 hover:shadow-md hover:shadow-ink/5"
                          }`}
                      >
                        <button
                          onClick={() => setOpen(isOpen ? null : f.id)}
                          className="w-full px-[22px] py-5 flex items-center gap-4 text-left"
                        >
                          {/* Numéro */}
                          <span
                            className={`text-[11px] font-bold w-6 h-6 flex items-center justify-center
                              rounded-lg flex-shrink-0 transition-all duration-300
                              ${isOpen
                                ? "bg-white/10 text-white/45"
                                : "bg-ink/[0.08] text-ink/35"
                              }`}
                          >
                            {num}
                          </span>

                          {/* Question */}
                          <span
                            className={`flex-1 font-semibold text-base leading-snug transition-colors duration-300
                              ${isOpen ? "text-white" : "text-ink"}`}
                          >
                            {search ? highlightText(question || "", search) : question}
                          </span>

                          {/* Chevron */}
                          <ChevronDown
                            className={`w-5 h-5 flex-shrink-0 transition-all duration-300
                              ${isOpen ? "rotate-180 text-accent" : "text-ink/25"}`}
                          />
                        </button>

                        {/* Réponse animée */}
                        <div
                          className={`transition-all duration-300 overflow-hidden
                            ${isOpen ? "max-h-80" : "max-h-0"}`}
                        >
                          <div className="px-[22px] pb-6">
                            <div className="h-px bg-white/10 mb-4" />
                            <p className="text-white/60 text-sm leading-[1.8]">
                              {answer}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

        {/* ── CTA CONTACT ── */}
        {!loading && (
          <div className="mt-4 rounded-3xl p-10 text-center border border-ink/[0.07] bg-peach">
            <div className="w-12 h-12 bg-ink rounded-2xl flex items-center justify-center mx-auto mb-5">
              <MessageCircle className="w-5 h-5 text-cream" />
            </div>
            <p className="font-display text-2xl font-bold text-ink mb-2">
              {lang === "fr"
                ? "Vous n'avez pas trouvé votre réponse ?"
                : "Didn't find your answer?"}
            </p>
            <p className="text-ink/45 text-sm mb-7 max-w-xs mx-auto leading-relaxed">
              {lang === "fr"
                ? "Notre équipe répond à toutes vos questions sous 24h."
                : "Our team responds to all your questions within 24h."}
            </p>
            <a
              href="/contact"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-ink text-cream
                rounded-[14px] font-bold text-sm hover:bg-accent transition-all duration-200
                hover:-translate-y-0.5 hover:shadow-xl hover:shadow-accent/30"
            >
              <MessageCircle className="w-4 h-4" />
              {lang === "fr" ? "Nous contacter" : "Contact us"}
            </a>
          </div>
        )}

      </div>
    </section>
  );
}

// ── Composant bouton catégorie ──
function CategoryButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-full text-sm font-semibold border-[1.5px] transition-all duration-200
        ${active
          ? "bg-ink text-cream border-ink"
          : "bg-peach text-ink/50 border-transparent hover:text-ink hover:border-ink/15"
        }`}
    >
      {children}
    </button>
  );
}

// ── Helper : surligner le texte recherché ──
function highlightText(text, search) {
  if (!search) return text;
  const parts = text.split(new RegExp(`(${search})`, "gi"));
  return parts.map((part, i) =>
    part.toLowerCase() === search.toLowerCase()
      ? (
        <mark key={i} className="bg-accent/25 text-ink rounded px-0.5 not-italic">
          {part}
        </mark>
      )
      : part
  );
}