import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Instagram, Linkedin, Facebook, Mail, MapPin, Phone, Send, Clock, ChevronRight } from "lucide-react";

/* ─── Logo ─────────────────────────────────────────────── */
function NovaLogo() {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center font-display font-bold text-xl text-cream flex-shrink-0">
        N
      </div>
      <span className="font-display text-[30px] font-bold text-cream leading-none">
        Nova<span className="text-accent">.</span>
      </span>
    </div>
  );
}

/* ─── Bouton réseaux sociaux ────────────────────────────── */
function SocialBtn({ href, icon: Icon, label }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="w-10 h-10 rounded-lg border border-ink-soft flex items-center justify-center text-olive hover:border-accent hover:text-accent hover:bg-accent/5 transition-all duration-200"
    >
      <Icon size={18} />
    </a>
  );
}

/* ─── Ligne de contact ──────────────────────────────────── */
function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/25 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon size={16} className="text-accent" />
      </div>
      <div>
        <p className="text-[11px] text-olive/70 uppercase tracking-[1.5px] mb-1">{label}</p>
        <p className="text-[15px] text-sage leading-snug">{value}</p>
      </div>
    </div>
  );
}

/* ─── Titre de colonne ──────────────────────────────────── */
function ColTitle({ children }) {
  return (
    <h4 className="font-display text-[18px] font-bold text-cream inline-block pb-2.5 mb-5 border-b-2 border-accent">
      {children}
    </h4>
  );
}

/* ─── Newsletter ────────────────────────────────────────── */
function Newsletter() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function handleSend() {
    if (!email) return;
    // TODO: connecter à votre API newsletter
    setSent(true);
    setEmail("");
  }

  return (
    <div>
      <p className="text-[14px] text-olive leading-relaxed mb-3">
        Abonnez-vous pour recevoir nos actualités et conseils digitaux.
      </p>

      {sent ? (
        <p className="text-accent text-[15px] py-3">✓ Merci, vous êtes abonné·e !</p>
      ) : (
        <div
          className="flex items-stretch rounded-lg overflow-hidden border border-ink-soft bg-ink-soft mb-3"
          style={{ height: "48px" }}
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Votre adresse email"
            className="bg-transparent border-none flex-1 min-w-0 px-4 text-[15px] text-cream placeholder-olive/50 outline-none font-sans"
          />
          <button
            onClick={handleSend}
            style={{ width: "52px", flexShrink: 0 }}
            className="bg-accent hover:bg-accent-light flex items-center justify-center transition-colors duration-200"
            aria-label="S'abonner"
          >
            <Send size={16} className="text-cream" />
          </button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   FOOTER PRINCIPAL
═══════════════════════════════════════════════════════ */
export default function Footer() {
  const { t } = useTranslation();

  const navLinks = [
    { to: "/",          label: t("nav.home",      "Accueil")   },
    { to: "/about",     label: t("nav.about",     "À propos")  },
    { to: "/services",  label: t("nav.services",  "Services")  },
    { to: "/portfolio", label: t("nav.portfolio", "Portfolio") },
    { to: "/blog",      label: t("nav.blog",      "Blog")      },
    { to: "/faq",       label: "FAQ"                           },
    { to: "/contact",   label: t("nav.contact",   "Contact")   },
  ];

  return (
    <footer className="bg-ink text-cream pt-16 pb-0 px-6 md:px-12">

      {/* ── Grille principale ── */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 mb-14">

        {/* Colonne 1 — Branding */}
        <div>
          <NovaLogo />
          <p className="text-[15px] text-olive leading-relaxed mb-6 max-w-[250px]">
            {t(
              "footer.tagline",
              "Votre partenaire stratégique en transformation digitale et marketing en ligne."
            )}
          </p>
          <div className="flex gap-2.5">
            <SocialBtn href="https://facebook.com"           icon={Facebook}  label="Facebook"  />
            <SocialBtn href="https://linkedin.com"           icon={Linkedin}  label="LinkedIn"  />
            <SocialBtn href="https://instagram.com"          icon={Instagram} label="Instagram" />
            <SocialBtn href="mailto:contact@novadigital.tn" icon={Mail}      label="Email"     />
          </div>
        </div>

        {/* Colonne 2 — Navigation */}
        <div>
          <ColTitle>Navigation</ColTitle>
          <ul className="space-y-3">
            {navLinks.map(({ to, label }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="group flex items-center gap-1.5 text-[15px] text-olive hover:text-cream transition-colors duration-200"
                >
                  <ChevronRight
                    size={14}
                    className="text-accent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-shrink-0"
                  />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Colonne 3 — Contact */}
        <div>
          <ColTitle>Contact</ColTitle>
          <div className="mt-1">
            <InfoRow icon={MapPin} label="Adresse"   value="Tunis, Tunisie"         />
            <InfoRow icon={Phone}  label="Téléphone" value="(+216) 71 234 567"       />
            <InfoRow icon={Mail}   label="Email"     value="contact@novadigital.tn"  />
            <InfoRow icon={Clock}  label="Horaires"  value="Lundi – Vendredi  8H00 – 17H00"/>
          </div>
        </div>

        {/* Colonne 4 — Newsletter */}
        <div>
          <ColTitle>Newsletter</ColTitle>
          <Newsletter />
        </div>

      </div>

      {/* ── Barre de bas de page ── */}
      <div className="border-t border-ink-soft py-5 max-w-6xl mx-auto grid grid-cols-3 items-center gap-4">

        {/* Gauche */}
        <p className="text-[13px] text-olive/40">
          Nova Digital — Tunis, Tunisie
        </p>

        {/* Centre — copyright */}
        <p className="text-[14px] text-olive text-center whitespace-nowrap">
          © {new Date().getFullYear()} – Nova Digital.{" "}
          {t("footer.rights", "Tous droits réservés.")}
        </p>

        {/* Droite — lien admin discret mais lisible */}
        <Link
          to="/admin/login"
          className="text-[13px] text-olive/50 hover:text-olive tracking-wide text-right transition-colors duration-300"
          aria-label="Espace administrateur"
        >
          Espace administrateur
        </Link>

      </div>
    </footer>
  );
}