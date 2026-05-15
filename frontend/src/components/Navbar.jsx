// ============================================================
//  Nova Digital — components/Navbar.jsx
//  Services dropdown dynamique depuis l'API (sans prix)
// ============================================================

import { Link, NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useState, useEffect, useRef } from "react";
import { Menu, X, Globe, Search, ChevronDown,
         Code, Globe as GlobeIcon, Paintbrush, Smartphone, Megaphone,
         Database, Cloud, Shield, Rocket, Layout,
         Palette, Code2, Sparkles } from "lucide-react";
import SearchOverlay from "./SearchOverlay";
import api from "../utils/api.js";

// ⬇️  Remplacez ce chemin par l'emplacement réel de votre logo dans le projet
import logoSrc from "../assets/Logo_Nova.png";

/* ── Icon mapping ── */
const ICONS = {
  Code, Globe: GlobeIcon, Paintbrush, Smartphone, Megaphone,
  Database, Cloud, Shield, Rocket, Layout,
  Palette, Code2, Sparkles,
};

const getIcon = (name, size = 15) => {
  const Icon = ICONS[name] || Rocket;
  return <Icon size={size} />;
};

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const [open, setOpen]               = useState(false);
  const [searchOpen, setSearchOpen]   = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [services, setServices]       = useState([]);

  const searchInputRef  = useRef(null);
  const dropdownRef     = useRef(null);
  const navigate        = useNavigate();

  const lang = i18n.language === "fr" ? "fr" : "en";

  /* ── Charger les services actifs ── */
  useEffect(() => {
    api.get("/services")
      .then((r) => setServices(r.data.filter((s) => s.active !== false)))
      .catch(() => {});
  }, []);

  /* ── Fermer dropdown si clic extérieur ── */
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setServicesOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const switchLang = () =>
    i18n.changeLanguage(i18n.language === "fr" ? "en" : "fr");

  const openSearch  = () => { setSearchOpen(true); setTimeout(() => searchInputRef.current?.focus(), 50); };
  const closeSearch = () => setSearchOpen(false);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") { closeSearch(); setServicesOpen(false); }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); openSearch(); }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  return (
    <>
      <SearchOverlay open={searchOpen} onClose={closeSearch} inputRef={searchInputRef} />

      <header className="sticky top-0 z-40 bg-cream/85 backdrop-blur-md border-b border-ink/5">
        <div className="container-x flex items-center justify-between py-4 px-6 md:px-12">

          {/* ── Logo ── */}
          <Link to="/" className="flex items-center">
            <img
              src={logoSrc}
              alt="Nova Digital"
              className="h-16 w-auto object-contain"
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-8">
            <NavLink to="/" end className={({ isActive }) => `relative text-sm font-medium tracking-wide transition after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-accent after:transition-all after:duration-250 ${isActive ? "text-accent after:w-full" : "text-ink/50 hover:text-ink after:w-0 hover:after:w-full"}`}>
              {t("nav.home")}
            </NavLink>

            <NavLink to="/about" className={({ isActive }) => `relative text-sm font-medium tracking-wide transition after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-accent after:transition-all after:duration-250 ${isActive ? "text-accent after:w-full" : "text-ink/50 hover:text-ink after:w-0 hover:after:w-full"}`}>
              {t("nav.about")}
            </NavLink>

            {/* ── SERVICES DROPDOWN ── */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setServicesOpen((v) => !v)}
                className={`relative flex items-center gap-1 text-sm font-medium tracking-wide transition after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-accent after:transition-all after:duration-250 ${servicesOpen ? "text-accent after:w-full" : "text-ink/50 hover:text-ink after:w-0 hover:after:w-full"}`}
              >
                {t("nav.services")}
                <ChevronDown size={13} className={`transition-transform duration-200 ${servicesOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Dropdown panel */}
              {servicesOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-4 w-72 bg-cream border border-ink/8 rounded-2xl shadow-2xl shadow-ink/10 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 z-50">

                  <div className="px-4 py-3 border-b border-ink/5 bg-peach/40">
                    <p className="text-xs font-bold uppercase tracking-widest text-accent">
                      {lang === "fr" ? "Nos Services" : "Our Services"}
                    </p>
                  </div>

                  {services.length === 0 ? (
                    <div className="px-4 py-6 text-center text-sm text-ink/40 italic">
                      {lang === "fr" ? "Aucun service disponible" : "No services available"}
                    </div>
                  ) : (
                    <div className="py-2">
                      {services.map((s) => (
                        <Link
                          key={s.id}
                          to={`/services/${s.slug}`}
                          onClick={() => setServicesOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-peach transition-colors group"
                        >
                          <div className="w-8 h-8 rounded-xl bg-accent/10 group-hover:bg-accent/20 flex items-center justify-center text-accent flex-shrink-0 transition-colors">
                            {getIcon(s.icon, 14)}
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-ink group-hover:text-accent transition-colors truncate">
                              {lang === "fr" ? s.title_fr : s.title_en}
                            </p>
                            {(s.excerpt_fr || s.excerpt_en) && (
                              <p className="text-xs text-ink/50 truncate mt-0.5">
                                {lang === "fr" ? s.excerpt_fr : s.excerpt_en}
                              </p>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <NavLink to="/portfolio" className={({ isActive }) => `relative text-sm font-medium tracking-wide transition after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-accent after:transition-all after:duration-250 ${isActive ? "text-accent after:w-full" : "text-ink/50 hover:text-ink after:w-0 hover:after:w-full"}`}>
              {t("nav.portfolio")}
            </NavLink>

            <NavLink to="/blog" className={({ isActive }) => `relative text-sm font-medium tracking-wide transition after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-accent after:transition-all after:duration-250 ${isActive ? "text-accent after:w-full" : "text-ink/50 hover:text-ink after:w-0 hover:after:w-full"}`}>
              {t("nav.blog")}
            </NavLink>

            <NavLink to="/contact" className={({ isActive }) => `relative text-sm font-medium tracking-wide transition after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-accent after:transition-all after:duration-250 ${isActive ? "text-accent after:w-full" : "text-ink/50 hover:text-ink after:w-0 hover:after:w-full"}`}>
              {t("nav.contact")}
            </NavLink>
          </nav>

          {/* Desktop actions */}
          <div className="hidden lg:flex items-center gap-2">
            <button onClick={openSearch} aria-label="Rechercher" className="w-9 h-9 rounded-full flex items-center justify-center text-ink hover:bg-ink/8 hover:text-accent transition">
              <Search size={17} />
            </button>
            <div className="w-px h-5 bg-ink/10 mx-1" />
            <button onClick={switchLang} className="flex items-center gap-1.5 text-xs font-semibold tracking-widest text-ink border border-ink/10 rounded-full px-3 py-1.5 hover:border-accent hover:text-accent transition">
              <Globe size={13} />
              {i18n.language.toUpperCase()}
            </button>
            <Link to="/quote" className="btn-primary text-sm ml-1">
              {t("nav.quote")}
            </Link>
          </div>

          {/* Mobile hamburger */}
          <div className="lg:hidden flex items-center gap-2">
            <button onClick={openSearch} aria-label="Rechercher" className="w-9 h-9 rounded-full flex items-center justify-center text-ink hover:bg-ink/8 transition">
              <Search size={18} />
            </button>
            <button className="text-ink" onClick={() => setOpen(!open)}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* ── MOBILE MENU ── */}
        {open && (
          <div className="lg:hidden bg-cream border-t border-ink/10 px-6 py-6 space-y-1">

            <NavLink to="/" end onClick={() => setOpen(false)} className="block px-3 py-2.5 text-ink font-medium rounded-xl hover:bg-peach transition-colors">
              {t("nav.home")}
            </NavLink>

            <NavLink to="/about" onClick={() => setOpen(false)} className="block px-3 py-2.5 text-ink font-medium rounded-xl hover:bg-peach transition-colors">
              {t("nav.about")}
            </NavLink>

            {/* Services accordion mobile */}
            <div>
              <button
                onClick={() => setMobileServicesOpen((v) => !v)}
                className="w-full flex items-center justify-between px-3 py-2.5 text-ink font-medium rounded-xl hover:bg-peach transition-colors"
              >
                <span>{t("nav.services")}</span>
                <ChevronDown size={15} className={`transition-transform duration-200 ${mobileServicesOpen ? "rotate-180" : ""}`} />
              </button>

              {mobileServicesOpen && (
                <div className="ml-3 mt-1 border-l-2 border-accent/20 pl-3 space-y-0.5">
                  {services.length === 0 ? (
                    <p className="text-xs text-ink/40 italic py-2 px-2">
                      {lang === "fr" ? "Aucun service disponible" : "No services available"}
                    </p>
                  ) : (
                    services.map((s) => (
                      <Link
                        key={s.id}
                        to={`/services/${s.slug}`}
                        onClick={() => { setOpen(false); setMobileServicesOpen(false); }}
                        className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-peach transition-colors group"
                      >
                        <div className="w-6 h-6 rounded-lg bg-accent/10 flex items-center justify-center text-accent flex-shrink-0">
                          {getIcon(s.icon, 12)}
                        </div>
                        <span className="text-sm text-ink/80 group-hover:text-accent transition-colors">
                          {lang === "fr" ? s.title_fr : s.title_en}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            <NavLink to="/portfolio" onClick={() => setOpen(false)} className="block px-3 py-2.5 text-ink font-medium rounded-xl hover:bg-peach transition-colors">
              {t("nav.portfolio")}
            </NavLink>

            <NavLink to="/blog" onClick={() => setOpen(false)} className="block px-3 py-2.5 text-ink font-medium rounded-xl hover:bg-peach transition-colors">
              {t("nav.blog")}
            </NavLink>

            <NavLink to="/contact" onClick={() => setOpen(false)} className="block px-3 py-2.5 text-ink font-medium rounded-xl hover:bg-peach transition-colors">
              {t("nav.contact")}
            </NavLink>

            <div className="flex gap-3 pt-3 border-t border-ink/8 mt-3">
              <button onClick={switchLang} className="text-sm px-3 py-2 border border-ink/10 rounded-xl">
                🌍 {i18n.language.toUpperCase()}
              </button>
              <Link to="/quote" onClick={() => setOpen(false)} className="btn-primary text-sm flex-1 justify-center">
                {t("nav.quote")}
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}