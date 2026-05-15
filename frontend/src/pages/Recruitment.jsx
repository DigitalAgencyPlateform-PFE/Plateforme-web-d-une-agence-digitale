// =====================================================
// Nova Digital — pages/Recruitment.jsx
// Design original conservé + espacement hero corrigé
// =====================================================

import { useEffect, useState, useRef } from "react";
import {
  Briefcase, Upload, X, CheckCircle, ChevronDown,
  MapPin, Clock, User, Mail, Phone, Calendar,
  Linkedin, Globe, FileText, Send, AlertCircle,
} from "lucide-react";
import api from "../utils/api.js";

// ─────────────────────────────────────────────────────
// VALIDATION — règles par champ
// ─────────────────────────────────────────────────────
const RULES = {
  full_name: (v) => {
    if (!v.trim())           return "Le nom complet est requis.";
    if (/\d/.test(v))        return "Le nom ne doit pas contenir de chiffres.";
    if (v.trim().length < 2) return "Minimum 2 caractères.";
    if (v.length > 160)      return "Trop long (max 160).";
    return null;
  },
  email: (v) => {
    if (!v.trim())                              return "L'email est requis.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Email invalide.";
    return null;
  },
  phone: (v) => {
    if (!v) return null;
    if (/[a-zA-Z]/.test(v))                   return "Le téléphone ne doit pas contenir de lettres.";
    if (!/^[\d\s+\-().]{6,20}$/.test(v))      return "Numéro invalide.";
    return null;
  },
  city: (v) => {
    if (!v) return null;
    if (/\d/.test(v))   return "La ville ne doit pas contenir de chiffres.";
    if (v.length > 100) return "Trop long.";
    return null;
  },
  position_desired: (v) => {
    if (!v.trim())      return "Le poste souhaité est requis.";
    if (v.length > 200) return "Trop long (max 200).";
    return null;
  },
  linkedin_url: (v) => {
    if (!v) return null;
    try {
      const url = new URL(v);
      if (!url.hostname.includes("linkedin.com")) return "URL LinkedIn invalide.";
      return null;
    } catch { return "URL LinkedIn invalide."; }
  },
  portfolio_url: (v) => {
    if (!v) return null;
    try { new URL(v); return null; } catch { return "URL portfolio invalide."; }
  },
  birth_date: (v) => {
    if (!v) return null;
    const d = new Date(v), now = new Date();
    if (isNaN(d)) return "Date invalide.";
    if (d > now)  return "Date dans le futur.";
    const age = (now - d) / (1000 * 60 * 60 * 24 * 365.25);
    if (age < 16)  return "Minimum 16 ans.";
    if (age > 100) return "Date invraisemblable.";
    return null;
  },
  message: (v) => {
    if (v && v.length > 2000) return "Max 2000 caractères.";
    return null;
  },
};

// ─────────────────────────────────────────────────────
// CUSTOM SELECT
// ─────────────────────────────────────────────────────
const EXP_OPTIONS = [
  { value: "0",  label: "Débutant (0 an)" },
  { value: "1",  label: "1 an"  },
  { value: "2",  label: "2 ans" },
  { value: "3",  label: "3 ans" },
  { value: "4",  label: "4 ans" },
  { value: "5",  label: "5 ans" },
  { value: "6",  label: "6 ans" },
  { value: "7",  label: "7 ans" },
  { value: "8",  label: "8 ans" },
  { value: "9",  label: "9 ans" },
  { value: "10", label: "10+ ans" },
];

function CustomSelect({ value, onChange, error }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const selected = EXP_OPTIONS.find((o) => o.value === String(value));

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`w-full pl-11 pr-9 py-3 rounded-xl border transition text-left text-sm
          bg-cream/5 focus:outline-none focus:ring-2
          ${error
            ? "border-red-500/50 focus:ring-red-500/30"
            : "border-cream/10 focus:ring-accent/40 focus:border-accent/40"
          }
          ${!selected ? "text-cream/30" : "text-cream"}`}
      >
        <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none" />
        {selected?.label || "Sélectionner"}
        <ChevronDown
          className={`absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/40
            transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          className="absolute z-50 top-full mt-1 w-full rounded-xl border border-cream/10
            bg-ink shadow-2xl overflow-y-auto"
          style={{ maxHeight: "200px" }}
        >
          {EXP_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between
                hover:bg-cream/5 transition
                ${value === opt.value ? "text-accent" : "text-cream/70"}`}
            >
              {opt.label}
              {value === opt.value && <CheckCircle className="w-3.5 h-3.5 text-accent shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────
// Page principale /recruitment
// ─────────────────────────────────────────────────────
export default function Recruitment() {
  const [offers, setOffers]               = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [selectedOffer, setSelectedOffer] = useState(null);
  const [showForm, setShowForm]           = useState(false);
  const [submitted, setSubmitted]         = useState(false);

  useEffect(() => {
    api.get("/recruitment/offers")
      .then((r) => setOffers(r.data))
      .catch(() => {})
      .finally(() => setLoadingOffers(false));
    window.scrollTo(0, 0);
  }, []);

  const handleApply = (offer = null) => {
    setSelectedOffer(offer);
    setShowForm(true);
  };

  // ── Écran succès ─────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-accent" />
          </div>
          <h2 className="font-display text-3xl text-ink mb-4">Candidature envoyée !</h2>
          <p className="text-ink/60 leading-relaxed mb-8">
            Merci pour votre intérêt. Nous avons bien reçu votre dossier et vous
            contacterons dans les meilleurs délais.
          </p>
          <button
            onClick={() => { setSubmitted(false); setShowForm(false); }}
            className="btn-primary"
          >
            Retour aux offres
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cream min-h-screen">

      {/* ── HERO + OFFRES : même section, pas d'espace intermédiaire ── */}
      <section className="container-x pt-32 pb-24">

        {/* Hero */}
        <div className="max-w-2xl mb-14">
          <span className="chip mb-6">Rejoignez-nous</span>
          <h1 className="display-xxl text-5xl md:text-6xl text-ink mb-6">
            Construisons ensemble<br />
            <span className="text-accent">l'agence de demain</span>
          </h1>
          <p className="text-ink/60 text-lg leading-relaxed mb-8 max-w-xl">
            Nous cherchons des talents passionnés pour renforcer notre équipe.
            Rejoignez une agence digitale en pleine croissance.
          </p>
          <button onClick={() => handleApply(null)} className="btn-primary">
            <Send className="w-4 h-4" />
            Candidature spontanée
          </button>
        </div>

        {/* Séparateur visuel léger */}
        <div className="w-full h-px bg-ink/8 mb-10" />

        {/* Offres */}
        <h2 className="font-display text-3xl text-ink mb-8">Nos offres actuelles</h2>

        {loadingOffers ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-peach rounded-2xl p-6 animate-pulse h-48" />
            ))}
          </div>
        ) : offers.length === 0 ? (
          <div className="text-center py-16 text-ink/50">
            <Briefcase className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>Aucune offre disponible pour le moment.</p>
            <button onClick={() => handleApply(null)} className="btn-outline mt-6">
              Envoyer une candidature spontanée
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {offers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} onApply={() => handleApply(offer)} />
            ))}
          </div>
        )}

      </section>

      {/* ── MODAL FORMULAIRE ── */}
      {showForm && (
        <>
          <div
            className="fixed inset-0 z-40 bg-ink/70 backdrop-blur-sm"
            onClick={() => setShowForm(false)}
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="bg-ink rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col"
              style={{ maxHeight: "90vh" }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header fixe */}
              <div className="flex items-start justify-between px-7 pt-7 pb-5 border-b border-cream/10 shrink-0">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-cream/40 mb-1.5 block">
                    Postuler
                  </span>
                  <h2 className="font-display text-2xl text-cream leading-tight">
                    {selectedOffer
                      ? `Candidature — ${selectedOffer.title}`
                      : "Candidature spontanée"}
                  </h2>
                </div>
                <button
                  onClick={() => setShowForm(false)}
                  className="w-9 h-9 rounded-full border border-cream/10 flex items-center
                    justify-center text-cream/40 hover:text-cream hover:border-cream/30 transition shrink-0 mt-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Contenu scrollable */}
              <div className="overflow-y-auto px-7 py-6 flex-1">
                <ApplicationForm
                  offer={selectedOffer}
                  onSuccess={() => { setShowForm(false); setSubmitted(true); }}
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────
// OfferCard
// ─────────────────────────────────────────────────────
function OfferCard({ offer, onApply }) {
  const [expanded, setExpanded] = useState(false);

  const typeColors = {
    CDI:        "bg-green-100 text-green-700",
    CDD:        "bg-blue-100 text-blue-700",
    Stage:      "bg-violet-100 text-violet-700",
    Freelance:  "bg-orange-100 text-orange-700",
    Alternance: "bg-pink-100 text-pink-700",
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-ink/5 hover:shadow-xl transition-all duration-300 group">
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
          <Briefcase className="w-6 h-6 text-accent" />
        </div>
        <span className={`text-xs px-3 py-1 rounded-full font-medium ${typeColors[offer.type] || "bg-gray-100 text-gray-600"}`}>
          {offer.type}
        </span>
      </div>
      <h3 className="font-display text-xl text-ink mb-2 group-hover:text-accent transition">
        {offer.title}
      </h3>
      <div className="flex flex-wrap gap-3 text-xs text-ink/50 mb-4">
        {offer.department && (
          <span className="flex items-center gap-1"><User className="w-3 h-3" />{offer.department}</span>
        )}
        {offer.location && (
          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{offer.location}</span>
        )}
      </div>
      {expanded && offer.description && (
        <p className="text-sm text-ink/60 leading-relaxed mb-4 border-t border-ink/5 pt-4">
          {offer.description}
        </p>
      )}
      {expanded && offer.requirements && (
        <p className="text-xs text-ink/50 mb-4">
          <strong className="text-ink/70">Prérequis :</strong> {offer.requirements}
        </p>
      )}
      <div className="flex items-center gap-3 mt-4">
        <button onClick={onApply} className="flex-1 btn-primary text-sm justify-center py-2.5">
          Postuler
        </button>
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-10 h-10 rounded-full border border-ink/10 flex items-center justify-center hover:bg-ink/5 transition"
        >
          <ChevronDown className={`w-4 h-4 text-ink/50 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────
// ApplicationForm — validation complète
// ─────────────────────────────────────────────────────
function ApplicationForm({ offer, onSuccess }) {
  const [form, setForm] = useState({
    full_name:         "",
    email:             "",
    phone:             "",
    birth_date:        "",
    city:              "",
    linkedin_url:      "",
    portfolio_url:     "",
    position_desired:  offer?.title || "",
    experience_years:  "",
    availability_date: "",
    message:           "",
  });
  const [touched, setTouched]         = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [cv, setCv]                   = useState(null);
  const [coverLetter, setCoverLetter] = useState(null);
  const [loading, setLoading]         = useState(false);
  const [serverError, setServerError] = useState("");

  const validateOne = (name, value) => {
    const err = RULES[name] ? RULES[name](value) : null;
    setFieldErrors((fe) => ({ ...fe, [name]: err }));
    return err;
  };

  const set = (field) => (rawValue) => {
    const v = typeof rawValue === "string" ? rawValue : rawValue?.target?.value ?? "";
    setForm((f) => ({ ...f, [field]: v }));
    if (touched[field]) validateOne(field, v);
  };

  const setPhone = (e) => {
    const v = e.target.value.replace(/[a-zA-Z]/g, "");
    setForm((f) => ({ ...f, phone: v }));
    if (touched.phone) validateOne("phone", v);
  };

  const setCity = (e) => {
    const v = e.target.value.replace(/\d/g, "");
    setForm((f) => ({ ...f, city: v }));
    if (touched.city) validateOne("city", v);
  };

  const onBlur = (field) => () => {
    setTouched((t) => ({ ...t, [field]: true }));
    validateOne(field, form[field]);
  };

  const handleFile = (setter, key) => (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setFieldErrors((fe) => ({ ...fe, [key]: "PDF uniquement." }));
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((fe) => ({ ...fe, [key]: "Max 5 Mo." }));
      e.target.value = "";
      return;
    }
    setter(file);
    setFieldErrors((fe) => ({ ...fe, [key]: null }));
  };

  const validateAll = () => {
    const errs = {}, allTouched = {};
    Object.keys(form).forEach((k) => {
      allTouched[k] = true;
      errs[k] = RULES[k] ? RULES[k](form[k]) : null;
    });
    if (!cv) errs.cv = "Le CV (PDF) est obligatoire.";
    setTouched(allTouched);
    setFieldErrors(errs);
    return Object.values(errs).every((e) => !e);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validateAll()) return;

    const formData = new FormData();
    Object.entries(form).forEach(([k, v]) => { if (v !== "") formData.append(k, v); });
    if (offer?.id) formData.append("job_offer_id", offer.id);
    formData.append("cv", cv);
    if (coverLetter) formData.append("cover_letter", coverLetter);

    setLoading(true);
    try {
      await api.post("/recruitment/apply", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onSuccess();
    } catch (err) {
      setServerError(err?.response?.data?.error || "Une erreur est survenue. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">

      {serverError && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <p className="text-red-400 text-sm">{serverError}</p>
        </div>
      )}

      {/* ── Infos personnelles ── */}
      <FormSection title="Informations personnelles" icon={<User className="w-4 h-4" />}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          <FormField label="Nom complet *" error={fieldErrors.full_name}>
            <input
              type="text" value={form.full_name}
              onChange={(e) => set("full_name")(e.target.value)}
              onBlur={onBlur("full_name")}
              placeholder="Jean Dupont"
              className={inputCls(fieldErrors.full_name)}
            />
          </FormField>

          <FormField label="Email *" error={fieldErrors.email}>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none" />
              <input
                type="email" value={form.email}
                onChange={(e) => set("email")(e.target.value)}
                onBlur={onBlur("email")}
                placeholder="you@example.com"
                className={`${inputCls(fieldErrors.email)} pl-11`}
              />
            </div>
          </FormField>

          <FormField label="Téléphone" error={fieldErrors.phone} hint="Chiffres uniquement">
            <div className="relative">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none" />
              <input
                type="tel" value={form.phone}
                onChange={setPhone} onBlur={onBlur("phone")}
                placeholder="+216 XX XXX XXX"
                className={`${inputCls(fieldErrors.phone)} pl-11`}
              />
            </div>
          </FormField>

          <FormField label="Ville" error={fieldErrors.city} hint="Lettres uniquement">
            <div className="relative">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none" />
              <input
                type="text" value={form.city}
                onChange={setCity} onBlur={onBlur("city")}
                placeholder="Tunis, Sfax…"
                className={`${inputCls(fieldErrors.city)} pl-11`}
              />
            </div>
          </FormField>

          <FormField label="Date de naissance" error={fieldErrors.birth_date}>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none" />
              <input
                type="date" value={form.birth_date}
                onChange={(e) => set("birth_date")(e.target.value)}
                onBlur={onBlur("birth_date")}
                className={`${inputCls(fieldErrors.birth_date)} pl-11`}
              />
            </div>
          </FormField>

          <FormField label="LinkedIn" error={fieldErrors.linkedin_url}>
            <div className="relative">
              <Linkedin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none" />
              <input
                type="url" value={form.linkedin_url}
                onChange={(e) => set("linkedin_url")(e.target.value)}
                onBlur={onBlur("linkedin_url")}
                placeholder="https://linkedin.com/in/…"
                className={`${inputCls(fieldErrors.linkedin_url)} pl-11`}
              />
            </div>
          </FormField>

        </div>
      </FormSection>

      {/* ── Candidature ── */}
      <FormSection title="Votre candidature" icon={<Briefcase className="w-4 h-4" />}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          <FormField label="Poste souhaité *" error={fieldErrors.position_desired} className="sm:col-span-2">
            <input
              type="text" value={form.position_desired}
              onChange={(e) => set("position_desired")(e.target.value)}
              onBlur={onBlur("position_desired")}
              placeholder="Ex : Développeur React"
              className={inputCls(fieldErrors.position_desired)}
            />
          </FormField>

          <FormField label="Années d'expérience" error={fieldErrors.experience_years}>
            <CustomSelect
              value={form.experience_years}
              onChange={(v) => set("experience_years")(v)}
              error={fieldErrors.experience_years}
            />
          </FormField>

          <FormField label="Disponibilité" error={fieldErrors.availability_date}>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none" />
              <input
                type="date" value={form.availability_date}
                onChange={(e) => set("availability_date")(e.target.value)}
                className={`${inputCls(fieldErrors.availability_date)} pl-11`}
              />
            </div>
          </FormField>

          <FormField label="Portfolio / Site web" error={fieldErrors.portfolio_url} className="sm:col-span-2">
            <div className="relative">
              <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/30 pointer-events-none" />
              <input
                type="url" value={form.portfolio_url}
                onChange={(e) => set("portfolio_url")(e.target.value)}
                onBlur={onBlur("portfolio_url")}
                placeholder="https://monportfolio.com"
                className={`${inputCls(fieldErrors.portfolio_url)} pl-11`}
              />
            </div>
          </FormField>

        </div>

        <FormField label="Message / Présentation" error={fieldErrors.message} className="mt-4">
          <div className="relative">
            <textarea
              value={form.message} rows={3}
              onChange={(e) => set("message")(e.target.value)}
              onBlur={onBlur("message")}
              placeholder="Parlez-nous de vous, de vos motivations…"
              className={`${inputCls(fieldErrors.message)} resize-none`}
            />
            <span className={`absolute bottom-2.5 right-3 text-xs pointer-events-none
              ${form.message.length > 1800 ? "text-red-400" : "text-cream/20"}`}>
              {form.message.length}/2000
            </span>
          </div>
        </FormField>
      </FormSection>

      {/* ── Documents ── */}
      <FormSection title="Documents" icon={<FileText className="w-4 h-4" />}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FileUploadField
            label="CV (PDF) *"
            file={cv}
            onChange={handleFile(setCv, "cv")}
            error={fieldErrors.cv}
            onRemove={() => { setCv(null); setFieldErrors((fe) => ({ ...fe, cv: null })); }}
          />
          <FileUploadField
            label="Lettre de motivation (optionnel)"
            file={coverLetter}
            onChange={handleFile(setCoverLetter, "cover_letter")}
            error={fieldErrors.cover_letter}
            onRemove={() => setCoverLetter(null)}
          />
        </div>
        <p className="text-cream/20 text-xs mt-2">PDF uniquement — max 5 Mo par fichier</p>
      </FormSection>

      <button
        type="submit" disabled={loading}
        className="w-full py-3.5 rounded-xl bg-accent text-cream font-semibold text-base
          hover:bg-accent-light transition disabled:opacity-50 disabled:cursor-not-allowed
          flex items-center justify-center gap-3"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-cream/30 border-t-cream rounded-full animate-spin" />
            Envoi en cours…
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            Envoyer ma candidature
          </>
        )}
      </button>
    </form>
  );
}

// ─────────────────────────────────────────────────────
// Sous-composants
// ─────────────────────────────────────────────────────
function FormSection({ title, icon, children }) {
  return (
    <div>
      <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-cream/10">
        <div className="w-7 h-7 rounded-lg bg-accent/20 flex items-center justify-center text-accent shrink-0">
          {icon}
        </div>
        <h3 className="text-cream font-semibold text-sm">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function FormField({ label, error, hint, children, className = "" }) {
  return (
    <div className={className}>
      <label className="block text-xs uppercase tracking-widest text-cream/40 mb-1.5">
        {label}
      </label>
      {children}
      {error && (
        <p className="flex items-center gap-1 text-red-400 text-xs mt-1">
          <AlertCircle className="w-3 h-3 shrink-0" />{error}
        </p>
      )}
      {hint && !error && (
        <p className="text-cream/20 text-xs mt-1">{hint}</p>
      )}
    </div>
  );
}

function FileUploadField({ label, file, onChange, error, onRemove }) {
  return (
    <FormField label={label} error={error}>
      {file ? (
        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2.5
          ${error ? "border-red-500/40 bg-red-500/5" : "border-accent/30 bg-accent/10"}`}>
          <FileText className="w-4 h-4 text-accent shrink-0" />
          <span className="text-xs text-cream flex-1 truncate">{file.name}</span>
          <button
            type="button" onClick={onRemove}
            className="w-5 h-5 rounded-full border border-cream/10 flex items-center
              justify-center text-cream/30 hover:text-red-400 transition shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ) : (
        <label className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed
          rounded-xl p-5 cursor-pointer transition group
          ${error
            ? "border-red-500/50 bg-red-500/5"
            : "border-cream/10 hover:border-accent/40 bg-cream/5 hover:bg-cream/10"
          }`}>
          <Upload className={`w-5 h-5 transition ${error ? "text-red-400" : "text-cream/30 group-hover:text-accent"}`} />
          <span className="text-xs text-cream/40 text-center group-hover:text-cream/60 transition">
            Cliquer pour sélectionner<br />
            <span className="text-cream/20">PDF — max 5 Mo</span>
          </span>
          <input type="file" accept=".pdf" onChange={onChange} className="hidden" />
        </label>
      )}
    </FormField>
  );
}

const inputCls = (error) =>
  `w-full px-4 py-3 rounded-xl border transition bg-cream/5 text-cream text-sm
   placeholder-cream/30 focus:outline-none focus:ring-2
   ${error
     ? "border-red-500/50 focus:ring-red-500/30"
     : "border-cream/10 focus:ring-accent/40 focus:border-accent/40"
   }`;

// ─────────────────────────────────────────────────────
// BOUTON FLOTTANT
// ─────────────────────────────────────────────────────
export function RecruitmentButton() {
  const [active, setActive]   = useState(false);
  const [tooltip, setTooltip] = useState(false);

  useEffect(() => {
    api.get("/recruitment/status")
      .then((r) => setActive(r.data.active))
      .catch(() => {});
  }, []);

  if (!active) return null;

  return (
    <div className="fixed bottom-6 right-24 z-40 flex flex-col items-end gap-2">
      {tooltip && (
        <div className="bg-ink text-cream text-xs px-3 py-2 rounded-lg whitespace-nowrap
          shadow-lg animate-fade-up">
          Nous recrutons !
        </div>
      )}
      <a
        href="/recruitment"
        onMouseEnter={() => setTooltip(true)}
        onMouseLeave={() => setTooltip(false)}
        className="w-14 h-14 rounded-full bg-ink text-cream shadow-xl
          hover:scale-110 transition-transform flex items-center justify-center group"
        title="Rejoignez-nous"
      >
        <Briefcase className="w-6 h-6 group-hover:scale-110 transition-transform" />
      </a>
    </div>
  );
}