import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowUpRight, ArrowRight, Phone, Mail, MessageSquare,
  CalendarDays, CheckCircle2, Globe, Megaphone, Database,
  Code, Paintbrush, Smartphone, Shield, Rocket, Layout,
  Palette, Code2, Search, Sparkles, Cloud,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import api from "../utils/api.js";

const ICONS = {
  Code, Globe, Paintbrush, Smartphone, Megaphone,
  Database, Cloud, Shield, Rocket, Layout,
  Palette, Code2, Search, Sparkles,
};
const getIcon = (name, size = 20) => {
  const Icon = ICONS[name] || Rocket;
  return <Icon size={size} />;
};

/* ── COUNT-UP HOOK ── */
function useCountUp(target, duration = 1800, start = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime = null;
    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, start]);
  return count;
}

/* ── STAT ITEM ── */
function StatItem({ value, suffix, label, started }) {
  const num = useCountUp(value, 1800, started);
  return (
    <div className="flex flex-col items-center">
      <p className="font-display text-3xl md:text-4xl font-bold text-cream tabular-nums">
        {num}{suffix}
      </p>
      <p className="text-xs text-cream/50 mt-1.5 uppercase tracking-widest leading-snug text-center">{label}</p>
    </div>
  );
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "fr" ? "fr" : "en";

  const [services, setServices]   = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [statsStarted, setStatsStarted] = useState(false);
  const statsRef = useRef(null);

  useEffect(() => {
    api.get("/services")
      .then((r) => setServices(r.data.filter((s) => s.active !== false).slice(0, 6)))
      .catch(() => setServices([]));
    api.get("/portfolio")
      .then((r) => setPortfolio(r.data.slice(0, 4)))
      .catch(() => setPortfolio([]));
  }, []);

  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setStatsStarted(true); observer.disconnect(); } },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const stats = [
    { value: 250, suffix: "+", label: lang === "fr" ? "Projets livrés"      : "Projects delivered" },
    { value: 180, suffix: "+", label: lang === "fr" ? "Clients satisfaits"  : "Happy clients"       },
    { value: 10,  suffix: "+", label: lang === "fr" ? "Années d'expérience" : "Years of experience" },
    { value: 25,  suffix: "+", label: lang === "fr" ? "Récompenses"         : "Awards"              },
  ];

  const expertise = [
    {
      tag:   lang === "fr" ? "Site Web" : "Website",
      title: lang === "fr"
        ? "Votre site web génère-t-il des résultats concrets ?"
        : "Is your website generating concrete results?",
      desc: lang === "fr"
        ? "Un site performant doit être visible, attractif et convaincant. Nous concevons des interfaces modernes orientées conversion pour maximiser votre retour sur investissement."
        : "A high-performing website must be visible, attractive and convincing. We design modern conversion-focused interfaces to maximize your ROI.",
      bullets: lang === "fr"
        ? ["Visibilité optimale sur Google", "Design attractif & moderne", "Taux de conversion élevé", "Expérience mobile parfaite"]
        : ["Optimal Google visibility", "Attractive & modern design", "High conversion rate", "Perfect mobile experience"],
      cta:  lang === "fr" ? "Découvrir nos solutions web" : "Discover our web solutions",
      link: "/services/web-design",
      Icon: Globe,
    },
    {
      tag:   lang === "fr" ? "Réseaux Sociaux" : "Social Media",
      title: lang === "fr"
        ? "Transformez vos réseaux sociaux en levier de croissance"
        : "Turn your social media into a growth lever",
      desc: lang === "fr"
        ? "Une présence sociale cohérente et stratégique renforce votre marque et fidélise votre audience. Nous créons et gérons vos contenus pour un impact maximal."
        : "A consistent social presence strengthens your brand and builds loyalty. We create and manage your content for maximum impact.",
      bullets: lang === "fr"
        ? ["Stratégie éditoriale sur mesure", "Contenus visuels impactants", "Community management", "Analyse des performances"]
        : ["Custom editorial strategy", "Impactful visual content", "Community management", "Performance analytics"],
      cta:  lang === "fr" ? "Booster ma présence sociale" : "Boost my social presence",
      link: "/services/marketing",
      Icon: Megaphone,
    },
    {
      tag:   lang === "fr" ? "Logiciel de Gestion" : "Management Software",
      title: lang === "fr"
        ? "Automatisez et centralisez vos opérations métier"
        : "Automate and centralize your business operations",
      desc: lang === "fr"
        ? "Des outils digitaux sur mesure pour optimiser vos processus internes. CRM, ERP, applications mobiles — nous développons les solutions qui font gagner du temps."
        : "Custom digital tools to optimize your internal processes. CRM, ERP, mobile apps — we build solutions that save time and money.",
      bullets: lang === "fr"
        ? ["Applications web & mobile", "Automatisation des tâches", "Données sécurisées & centralisées", "Intégrations sur mesure"]
        : ["Web & mobile applications", "Task automation", "Secure & centralized data", "Custom integrations"],
      cta:  lang === "fr" ? "Voir nos solutions logicielles" : "See our software solutions",
      link: "/services/developpement-web",
      Icon: Database,
    },
  ];

  return (
    <>
      <Helmet>
        <title>Nova Digital — {t("hero.title_1")} {t("hero.title_2")}</title>
      </Helmet>

      {/* ══════════ HERO — Full-width image with overlay ══════════ */}
      <section className="relative w-full overflow-hidden" style={{ minHeight: "90vh" }}>

        {/* Background image — full width, responsive */}
        <div className="absolute inset-0 w-full h-full">
          <img
            src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1600&q=90"
            alt="Creative team at work"
            className="w-full h-full object-cover object-center"
          />
          {/* Dark gradient overlay for text readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/60 to-ink/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
        </div>

        {/* Hero content — on top of image */}
        <div className="relative z-10 container-x h-full flex flex-col justify-center py-28 md:py-36">
          <div className="max-w-2xl">
            <span className="inline-block px-4 py-1.5 rounded-full bg-accent/20 border border-accent/30 text-accent text-xs font-bold uppercase tracking-widest mb-6 backdrop-blur-sm">
              {t("hero.tagline")}
            </span>
            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl leading-[1.05] tracking-tight text-cream text-balance">
              {t("hero.title_1")}
              <br />
              <span className="text-accent">{t("hero.title_2")}</span>
            </h1>
            <p className="text-lg text-cream/70 mt-6 leading-relaxed max-w-lg">
              {t("hero.subtitle")}
            </p>
            <div className="flex flex-wrap gap-3 mt-10">
              <Link
                to="/quote"
                className="inline-flex items-center gap-2 px-7 py-4 bg-accent hover:bg-accent-light text-white font-semibold rounded-2xl shadow-lg shadow-accent/40 transition-all hover:shadow-xl hover:-translate-y-0.5 text-base"
              >
                {t("hero.cta_primary")} <ArrowUpRight size={18} />
              </Link>
              <Link
                to="/portfolio"
                className="inline-flex items-center gap-2 px-7 py-4 bg-white/10 hover:bg-white/20 text-cream font-semibold rounded-2xl border border-white/20 transition-all backdrop-blur-sm text-base"
              >
                {t("hero.cta_secondary")} <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>

        {/* ── STATS bar — anchored to bottom of hero ── */}
        <div
          ref={statsRef}
          className="relative z-10 w-full border-t border-white/10 backdrop-blur-md bg-ink/40"
        >
          <div className="container-x py-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
            {stats.map((s) => (
              <StatItem
                key={s.label}
                value={s.value}
                suffix={s.suffix}
                label={s.label}
                started={statsStarted}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ EXPERTISE ══════════ */}
      <section className="section bg-cream-dark">
        <div className="container-x">

          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="chip">{lang === "fr" ? "Notre expertise" : "Our expertise"}</span>
            <h2 className="font-display text-4xl md:text-5xl font-bold mt-4 text-ink leading-tight">
              {lang === "fr"
                ? <>Le digital au service de<br /><span className="text-accent">votre croissance</span></>
                : <>Digital at the service of<br /><span className="text-accent">your growth</span></>}
            </h2>
            <p className="text-ink/50 mt-4 text-base leading-relaxed max-w-lg mx-auto">
              {lang === "fr"
                ? "Trois piliers stratégiques pour développer votre présence digitale et accélérer votre activité."
                : "Three strategic pillars to develop your digital presence and accelerate your business."}
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            {expertise.map((item, i) => (
              <div
                key={i}
                className="group bg-cream rounded-3xl border border-ink/6 hover:border-accent/20 hover:shadow-2xl transition-all duration-400 flex flex-col overflow-hidden"
              >
                <div className="h-1 w-full bg-gradient-to-r from-accent via-accent/50 to-transparent" />
                <div className="p-8 flex flex-col flex-1">
                  <div className="flex items-center justify-between mb-7">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-accent/10 group-hover:bg-accent/18 flex items-center justify-center text-accent transition-colors">
                        <item.Icon size={19} />
                      </div>
                      <span className="text-xs font-bold tracking-widest uppercase text-accent">{item.tag}</span>
                    </div>
                    <span className="font-display text-5xl font-bold text-ink/6 group-hover:text-ink/10 transition-colors tabular-nums select-none leading-none">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="font-display text-[1.2rem] font-bold text-ink leading-snug mb-3">{item.title}</h3>
                  <p className="text-sm text-ink/50 leading-relaxed mb-6">{item.desc}</p>
                  <ul className="space-y-2.5 mb-8 flex-1">
                    {item.bullets.map((b, j) => (
                      <li key={j} className="flex items-center gap-2.5 text-sm text-ink/65">
                        <div className="w-5 h-5 rounded-full bg-accent/12 flex items-center justify-center flex-shrink-0">
                          <CheckCircle2 size={11} className="text-accent" />
                        </div>
                        {b}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={item.link}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:gap-3 transition-all duration-200 pt-5 border-t border-ink/7 mt-auto"
                  >
                    {item.cta} <ArrowRight size={14} className="flex-shrink-0" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ SERVICES ══════════ */}
      <section className="section">
        <div className="container-x">
          <div className="mb-14">
            <span className="chip">{t("services.tagline")}</span>
            <h2 className="font-display text-4xl md:text-5xl font-bold mt-4 text-ink">{t("services.title")}</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((s, i) => (
              <Link
                key={s.id || i}
                to={`/services/${s.slug}`}
                className="group relative bg-cream-dark hover:bg-ink rounded-3xl p-7 transition-all duration-500 hover:shadow-2xl hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-6">
                  <span className="font-display text-3xl font-bold text-accent/30 group-hover:text-accent/50 transition-colors tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-accent/10 group-hover:bg-accent/20 flex items-center justify-center text-accent transition-colors">
                    {getIcon(s.icon, 18)}
                  </div>
                </div>
                <h3 className="font-display text-xl font-bold text-ink group-hover:text-cream transition-colors mb-2">
                  {lang === "fr" ? s.title_fr : s.title_en}
                </h3>
                <p className="text-sm text-ink/55 group-hover:text-cream/55 transition-colors leading-relaxed line-clamp-2">
                  {lang === "fr" ? (s.excerpt_fr || s.description_fr) : (s.excerpt_en || s.description_en)}
                </p>
                {/* Prix supprimé */}
                <div className="mt-6 flex items-center justify-end">
                  <div className="w-8 h-8 rounded-xl bg-accent/10 group-hover:bg-accent flex items-center justify-center transition-all">
                    <ArrowUpRight size={14} className="text-accent group-hover:text-white group-hover:rotate-45 transition-all duration-300" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════ PORTFOLIO ══════════ */}
      <section className="section bg-cream-dark">
        <div className="container-x">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <span className="chip">{t("portfolio.tagline")}</span>
              <h2 className="font-display text-4xl md:text-5xl font-bold mt-4 text-ink">{t("portfolio.title")}</h2>
            </div>
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-2 px-5 py-3 bg-peach hover:bg-cream text-ink font-semibold rounded-2xl transition-all self-start md:self-auto"
            >
              {lang === "fr" ? "Voir tous les projets" : "See all projects"} <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {portfolio.map((p, i) => {
              const isFeatured = i === 0;
              return (
                <div
                  key={p.id}
                  className={`group relative rounded-3xl overflow-hidden bg-peach ${isFeatured ? "md:col-span-2 aspect-[16/7]" : "aspect-[4/3]"}`}
                >
                  <img
                    src={p.cover_url || "https://images.unsplash.com/photo-1559028012-481c04fa702d?w=800&q=80"}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
                    onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1559028012-481c04fa702d?w=800&q=80"; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
                  <div className="absolute inset-0 flex items-end p-7">
                    <div className="text-cream">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-xs font-semibold uppercase tracking-widest text-cream/70 bg-white/10 px-2.5 py-1 rounded-full backdrop-blur-sm">{p.category}</span>
                        {p.year && <span className="text-xs text-cream/50">{p.year}</span>}
                      </div>
                      <h3 className={`font-display font-bold leading-tight ${isFeatured ? "text-3xl md:text-4xl" : "text-2xl"}`}>{p.title}</h3>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══════════ CONFIEZ-NOUS ══════════ */}
      <section className="section bg-cream-dark relative overflow-hidden">
        <div className="absolute -top-40 right-0 w-[400px] h-[400px] rounded-full bg-accent/5 blur-3xl pointer-events-none" />
        <div className="container-x relative">
          <div className="max-w-3xl mx-auto text-center">
            <span className="chip mb-6 inline-block">
              {lang === "fr" ? "Pourquoi nous choisir ?" : "Why choose us?"}
            </span>
            <h2 className="font-display text-4xl md:text-6xl font-bold mt-3 text-ink leading-[1.05]">
              {lang === "fr"
                ? <>Confiez-nous <span className="text-accent">votre projet</span></>
                : <>Entrust us <span className="text-accent">your project</span></>}
            </h2>
            <p className="text-ink/50 mt-5 text-base md:text-lg leading-relaxed max-w-xl mx-auto">
              {lang === "fr"
                ? "L'agence web technologique pour votre solution digitale sur mesure. Un accompagnement stratégique sur le long terme avec chacun de nos clients."
                : "The technology web agency for your tailor-made digital solution. Long-term strategic support with each of our clients."}
            </p>
            <div className="mt-10">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-8 py-4 bg-accent hover:bg-accent-light text-white font-semibold rounded-2xl shadow-lg shadow-accent/30 transition-all hover:shadow-xl hover:-translate-y-0.5 text-base"
              >
                {lang === "fr" ? "Contactez-nous" : "Contact us"} <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ CONTACT BAR ══════════ */}
      <section className="border-t border-ink/8 bg-cream">
        <div className="container-x">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-ink/6">
            {[
              { href: "tel:+21600000000",              Icon: Phone,         label: lang === "fr" ? "Échanger par téléphone" : "Call us",          as: "a"    },
              { href: "mailto:contact@novadigital.tn", Icon: Mail,          label: lang === "fr" ? "Échanger par mail"      : "Email us",         as: "a"    },
              { href: "/contact",                      Icon: MessageSquare, label: lang === "fr" ? "Contactez-nous"         : "Contact us",       as: "link" },
              { href: "/appointment",                  Icon: CalendarDays,  label: lang === "fr" ? "Prendre RDV"            : "Book appointment", as: "link" },
            ].map(({ href, Icon, label, as }, i) => {
              const inner = (
                <div className="group flex items-center gap-4 px-6 py-6 hover:bg-cream-dark transition-all w-full">
                  <div className="w-11 h-11 rounded-full border border-ink/12 group-hover:border-accent/40 group-hover:bg-accent/8 flex items-center justify-center text-ink/40 group-hover:text-accent transition-all flex-shrink-0">
                    <Icon size={17} />
                  </div>
                  <span className="text-sm font-semibold text-ink/55 group-hover:text-ink transition-colors leading-snug">{label}</span>
                </div>
              );
              return as === "a"
                ? <a key={i} href={href}>{inner}</a>
                : <Link key={i} to={href}>{inner}</Link>;
            })}
          </div>
        </div>
      </section>
    </>
  );
}