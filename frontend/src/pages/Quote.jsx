// ============================================================
//  Nova Digital — pages/Quote.jsx
//  Formulaire de devis 100% dynamique
//  + Contrôles de saisie complets (front + validation)
// ============================================================

import { useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Check, ChevronRight, ChevronLeft, Send,
  User, Mail, Phone, Building2, Wallet, Clock,
  MessageSquare, Globe, Loader2, AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../utils/api.js";

// ─────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────

function parseOptions(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return raw.split(",").map((s) => s.trim()).filter(Boolean).map((s) => ({ value: s, label: s }));
  }
}

function normalizeOption(opt) {
  if (typeof opt === "string") return { value: opt, label: opt };
  return { value: opt.value ?? opt.label, label: opt.label ?? opt.value };
}

// ─────────────────────────────────────────────────────────────
//  Règles de validation — étape 2 (coordonnées)
// ─────────────────────────────────────────────────────────────

const FORM_RULES = {
  full_name: (v) => {
    if (!v.trim())           return "Le nom complet est requis.";
    if (/\d/.test(v))        return "Le nom ne doit pas contenir de chiffres.";
    if (v.trim().length < 2) return "Minimum 2 caractères.";
    if (v.length > 160)      return "Trop long (max 160 caractères).";
    return null;
  },
  email: (v) => {
    if (!v.trim())                              return "L'email est requis.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Email invalide.";
    if (v.length > 254)                         return "Email trop long.";
    return null;
  },
  phone: (v) => {
    if (!v) return null;
    if (/[a-zA-Z]/.test(v))                  return "Le téléphone ne doit pas contenir de lettres.";
    if (!/^[\d\s+\-().]{6,20}$/.test(v))     return "Numéro invalide (6–20 chiffres).";
    return null;
  },
  company: (v) => {
    if (!v) return null;
    if (v.length > 150) return "Trop long (max 150 caractères).";
    return null;
  },
  budget: (v) => {
    if (!v) return null;
    if (isNaN(Number(v)) || Number(v) < 0) return "Budget invalide (nombre positif).";
    if (Number(v) > 10_000_000)            return "Budget trop élevé.";
    return null;
  },
  deadline: (v) => {
    if (!v) return null;
    if (v.length > 100) return "Trop long (max 100 caractères).";
    return null;
  },
  message: (v) => {
    if (!v) return null;
    if (v.length > 2000) return "Max 2000 caractères.";
    return null;
  },
};

// ─────────────────────────────────────────────────────────────
//  Composants de questions dynamiques
// ─────────────────────────────────────────────────────────────

function QuestionRadio({ question, value, onChange, lang }) {
  const label = lang === "fr" ? question.label_fr : question.label_en;
  const options = parseOptions(lang === "fr" ? question.options_fr : question.options_en)
    .map(normalizeOption);

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <p className="font-medium text-ink text-sm">{label}</p>
        {!question.required && <span className="text-xs text-ink/40 ml-1">(optionnel)</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(selected ? "" : opt.value)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium
                border transition-all duration-200
                ${selected
                  ? "bg-ink text-cream border-ink shadow-sm scale-[1.02]"
                  : "bg-peach border-transparent text-ink/70 hover:border-ink/20 hover:text-ink"
                }`}
            >
              {opt.label}
              {selected && <Check size={12} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function QuestionCheckbox({ question, value = [], onChange, lang }) {
  const label = lang === "fr" ? question.label_fr : question.label_en;
  const options = parseOptions(lang === "fr" ? question.options_fr : question.options_en)
    .map(normalizeOption);

  const toggle = (v) =>
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <p className="font-medium text-ink text-sm">{label}</p>
        <span className="text-xs text-ink/40 ml-1">(plusieurs choix possibles)</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = value.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium
                border transition-all duration-200
                ${selected
                  ? "bg-ink text-cream border-ink shadow-sm"
                  : "bg-peach border-transparent text-ink/70 hover:border-ink/20 hover:text-ink"
                }`}
            >
              {opt.label}
              {selected && <Check size={12} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function QuestionSelect({ question, value, onChange, lang }) {
  const label = lang === "fr" ? question.label_fr : question.label_en;
  const options = parseOptions(lang === "fr" ? question.options_fr : question.options_en)
    .map(normalizeOption);

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <p className="font-medium text-ink text-sm">{label}</p>
        {!question.required && <span className="text-xs text-ink/40 ml-1">(optionnel)</span>}
      </div>
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-5 py-3 rounded-full bg-peach focus:outline-none
          focus:ring-2 focus:ring-accent/30 text-sm appearance-none cursor-pointer"
      >
        <option value="">— Choisir —</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

function QuestionText({ question, value, onChange, lang }) {
  const label = lang === "fr" ? question.label_fr : question.label_en;
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <p className="font-medium text-ink text-sm">{label}</p>
        {!question.required && <span className="text-xs text-ink/40 ml-1">(optionnel)</span>}
      </div>
      <input
        type="text"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-5 py-3 rounded-full bg-peach focus:outline-none
          focus:ring-2 focus:ring-accent/30 text-sm"
      />
    </div>
  );
}

function QuestionTextarea({ question, value, onChange, lang }) {
  const label = lang === "fr" ? question.label_fr : question.label_en;
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <p className="font-medium text-ink text-sm">{label}</p>
        {!question.required && <span className="text-xs text-ink/40 ml-1">(optionnel)</span>}
      </div>
      <textarea
        rows={3}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-5 py-4 rounded-2xl bg-peach focus:outline-none
          focus:ring-2 focus:ring-accent/30 text-sm resize-none"
      />
    </div>
  );
}

function DynamicQuestion({ question, value, onChange, lang }) {
  const props = { question, value, onChange, lang };
  switch (question.field_type) {
    case "radio":    return <QuestionRadio    {...props} />;
    case "checkbox": return <QuestionCheckbox {...props} />;
    case "select":   return <QuestionSelect   {...props} />;
    case "textarea": return <QuestionTextarea {...props} />;
    default:         return <QuestionText     {...props} />;
  }
}

// ─────────────────────────────────────────────────────────────
//  Champ de formulaire avec message d'erreur
// ─────────────────────────────────────────────────────────────
function Field({ error, children }) {
  return (
    <div className="flex flex-col gap-1">
      {children}
      {error && (
        <p className="flex items-center gap-1 text-red-500 text-xs pl-2">
          <AlertCircle size={11} className="shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  Stepper
// ─────────────────────────────────────────────────────────────
const STEPS = ["Services", "Détails", "Informations", "Envoi"];

function Stepper({ current }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-12">
      {STEPS.map((label, i) => (
        <div key={i} className="flex items-center">
          <div className="flex flex-col items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
              transition-all duration-300
              ${i < current   ? "bg-accent text-cream" : ""}
              ${i === current ? "bg-ink text-cream ring-4 ring-ink/10 scale-110" : ""}
              ${i > current   ? "bg-peach text-ink/40" : ""}`}
            >
              {i < current ? <Check size={14} /> : i + 1}
            </div>
            <span className={`text-[10px] mt-1 font-medium tracking-wide
              ${i === current ? "text-ink" : "text-ink/35"}`}>
              {label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`w-16 h-px mx-1 mb-4 transition-all duration-500
              ${i < current ? "bg-accent" : "bg-ink/10"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  Page principale Quote
// ─────────────────────────────────────────────────────────────
export default function Quote() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "fr" ? "fr" : "en";

  const [services, setServices]               = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [servicesError, setServicesError]     = useState(false);
  const [selected, setSelected]               = useState([]);
  const [step, setStep]                       = useState(0);
  const [serviceAnswers, setServiceAnswers]   = useState({});
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [loading, setLoading]                 = useState(false);
  const [done, setDone]                       = useState(false);

  // ── État du formulaire coordonnées ──────────────────────────
  const [form, setForm] = useState({
    full_name: "", email: "", phone: "",
    company: "", budget: "", deadline: "", message: "",
  });
  const [touched, setTouched]         = useState({});
  const [fieldErrors, setFieldErrors] = useState({});

  // ── Charger les services ────────────────────────────────────
  useEffect(() => {
    setLoadingServices(true);
    setServicesError(false);
    api.get("/services")
      .then((r) => { setServices(r.data); setLoadingServices(false); })
      .catch(() => { setServicesError(true); setLoadingServices(false); });
  }, []);

  // ── Validation champ par champ ──────────────────────────────
  const validateOne = (name, value) => {
    const err = FORM_RULES[name] ? FORM_RULES[name](value) : null;
    setFieldErrors((fe) => ({ ...fe, [name]: err }));
    return err;
  };

  const onBlur = (field) => () => {
    setTouched((t) => ({ ...t, [field]: true }));
    validateOne(field, form[field]);
  };

  const validateAllForm = () => {
    const errs = {}, allTouched = {};
    Object.keys(form).forEach((k) => {
      allTouched[k] = true;
      errs[k] = FORM_RULES[k] ? FORM_RULES[k](form[k]) : null;
    });
    setTouched(allTouched);
    setFieldErrors(errs);
    return Object.values(errs).every((e) => !e);
  };

  // ── Setters avec filtrage temps réel ───────────────────────

  // Nom / Entreprise : bloque les chiffres
  const setName = (e) => {
    const v = e.target.value.replace(/\d/g, "");
    setForm((f) => ({ ...f, full_name: v }));
    if (touched.full_name) validateOne("full_name", v);
  };

  // Téléphone : bloque les lettres
  const setPhone = (e) => {
    const v = e.target.value.replace(/[a-zA-Z]/g, "");
    setForm((f) => ({ ...f, phone: v }));
    if (touched.phone) validateOne("phone", v);
  };

  // Budget : chiffres uniquement
  const setBudget = (e) => {
    const v = e.target.value.replace(/[^\d]/g, "");
    setForm((f) => ({ ...f, budget: v }));
    if (touched.budget) validateOne("budget", v);
  };

  // Setter générique pour les autres champs
  const set = (field) => (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, [field]: v }));
    if (touched[field]) validateOne(field, v);
  };

  // ── Saisie pour champ "message" avec compteur ───────────────
  const setMessage = (e) => {
    const v = e.target.value.slice(0, 2000); // hard limit
    setForm((f) => ({ ...f, message: v }));
    if (touched.message) validateOne("message", v);
  };

  // ── Logique services & questions ───────────────────────────
  const toggleService = (id) => {
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id]
    );
  };

  const selectedServices = services.filter((s) => selected.includes(s.id));
  const activeService    = selectedServices[activeServiceIdx];
  const questions        = activeService?.questions ?? [];

  const setAnswer = useCallback((questionId, value) => {
    setServiceAnswers((prev) => ({
      ...prev,
      [activeService.id]: {
        ...(prev[activeService.id] || {}),
        [questionId]: value,
      },
    }));
  }, [activeService]);

  const getAnswer = (questionId) =>
    serviceAnswers[activeService?.id]?.[questionId];

  const checkRequiredQuestions = () => {
    if (!activeService) return [];
    const answers = serviceAnswers[activeService.id] || {};
    return questions.filter((q) => {
      if (!q.required) return false;
      const val = answers[q.id];
      if (!val) return true;
      if (Array.isArray(val) && val.length === 0) return true;
      if (typeof val === "string" && val.trim() === "") return true;
      return false;
    });
  };

  const nextService = () => {
    const missing = checkRequiredQuestions();
    if (missing.length > 0) {
      const label = lang === "fr" ? missing[0].label_fr : missing[0].label_en;
      toast.error(`Champ obligatoire : "${label}"`);
      return;
    }
    if (activeServiceIdx < selectedServices.length - 1) {
      setActiveServiceIdx((i) => i + 1);
    } else {
      setStep(2);
      setActiveServiceIdx(0);
    }
  };

  const prevService = () => {
    if (activeServiceIdx > 0) {
      setActiveServiceIdx((i) => i - 1);
    } else {
      setStep(0);
    }
  };

  // Soumission étape 2 → étape 3 (avec validation)
  const handleInfoSubmit = (e) => {
    e.preventDefault();
    if (!validateAllForm()) {
      toast.error("Veuillez corriger les erreurs avant de continuer.");
      return;
    }
    setStep(3);
  };

  // Soumission finale
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/quotes", {
        ...form,
        service_ids:     selected,
        service_details: serviceAnswers,
      });
      toast.success("Demande envoyée ! Vous recevrez votre devis par email.");
      setDone(true);
    } catch (err) {
      toast.error(err?.response?.data?.error || "Erreur lors de l'envoi");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setDone(false); setStep(0); setSelected([]);
    setServiceAnswers({}); setActiveServiceIdx(0);
    setTouched({}); setFieldErrors({});
    setForm({ full_name: "", email: "", phone: "", company: "", budget: "", deadline: "", message: "" });
  };

  // Classes CSS communes
  const inputCls = (field) =>
    `w-full pl-10 pr-5 py-3 rounded-full bg-peach text-sm focus:outline-none
     focus:ring-2 transition
     ${fieldErrors[field] && touched[field]
       ? "ring-2 ring-red-400/50 bg-red-50/30"
       : "focus:ring-accent/30"
     }`;

  // ── Écran succès ────────────────────────────────────────────
  if (done) {
    return (
      <section className="section min-h-[70vh] flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-6">
            <Check size={40} className="text-accent" />
          </div>
          <h2 className="display-xxl text-4xl mb-4">Demande envoyée !</h2>
          <p className="text-ink/60 mb-8">
            Votre devis personnalisé a été généré et envoyé à{" "}
            <b>{form.email}</b>. Notre équipe vous contactera sous 48h.
          </p>
          <button onClick={resetForm} className="btn-primary">Nouveau devis</button>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container-x max-w-3xl">

        {/* En-tête */}
        <div className="text-center mb-10">
          <span className="chip">Devis gratuit</span>
          <h1 className="display-xxl text-5xl md:text-6xl mt-4">
            {t("quote.title") || "Demander un devis"}
          </h1>
          <p className="text-ink/60 mt-4 max-w-lg mx-auto">
            {t("quote.subtitle") ||
              "Sélectionnez vos services et répondez à quelques questions — recevez votre estimation par email."}
          </p>
        </div>

        <Stepper current={step} />

        {/* ── ÉTAPE 0 : Sélection des services ─────────────── */}
        {step === 0 && (
          <div className="animate-fade-up">
            <h2 className="font-display text-2xl mb-6 text-center">
              Quels services vous intéressent ?
            </h2>

            {loadingServices && (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <Loader2 size={32} className="text-accent animate-spin" />
                <p className="text-ink/50 text-sm">Chargement des services…</p>
              </div>
            )}

            {servicesError && !loadingServices && (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <AlertCircle size={32} className="text-red-400" />
                <p className="text-ink/60 text-sm">Impossible de charger les services.</p>
                <button onClick={() => window.location.reload()} className="btn-outline text-sm px-6 py-2">
                  Réessayer
                </button>
              </div>
            )}

            {!loadingServices && !servicesError && (
              <>
                <div className="grid sm:grid-cols-2 gap-3 mb-8">
                  {services.map((s) => {
                    const isSelected = selected.includes(s.id);
                    const title   = lang === "fr" ? s.title_fr   : s.title_en;
                    const excerpt = lang === "fr" ? s.excerpt_fr : s.excerpt_en;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleService(s.id)}
                        className={`relative text-left p-5 rounded-2xl border-2 transition-all duration-200
                          ${isSelected
                            ? "border-ink bg-ink text-cream shadow-lg scale-[1.02]"
                            : "bg-peach/60 border-transparent hover:shadow-md hover:scale-[1.01] hover:border-ink/10"
                          }`}
                      >
                        {isSelected && (
                          <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-accent
                            flex items-center justify-center">
                            <Check size={11} className="text-cream" />
                          </div>
                        )}
                        <p className="font-display text-lg leading-tight">{title}</p>
                        {excerpt && (
                          <p className={`text-xs mt-1.5 leading-relaxed
                            ${isSelected ? "text-cream/60" : "text-ink/50"}`}>
                            {excerpt}
                          </p>
                        )}
                        {s.questions?.length > 0 && (
                          <span className={`inline-block mt-3 text-[10px] font-medium px-2 py-0.5 rounded-full
                            ${isSelected ? "bg-cream/15 text-cream/70" : "bg-ink/8 text-ink/40"}`}>
                            {s.questions.length} question{s.questions.length > 1 ? "s" : ""}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selected.length > 0 && (
                  <p className="text-center text-sm text-ink/50 mb-6">
                    {selected.length} service{selected.length > 1 ? "s" : ""} sélectionné
                    {selected.length > 1 ? "s" : ""}
                  </p>
                )}

                <div className="flex justify-center">
                  <button
                    type="button"
                    disabled={selected.length === 0}
                    onClick={() => {
                      const hasQuestions = selectedServices.some((s) => s.questions?.length > 0);
                      setStep(hasQuestions ? 1 : 2);
                      setActiveServiceIdx(0);
                    }}
                    className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed px-10"
                  >
                    Continuer
                    <ChevronRight size={16} />
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── ÉTAPE 1 : Questions par service ──────────────── */}
        {step === 1 && activeService && (
          <div className="animate-fade-up">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs text-ink/40 font-medium tracking-wide uppercase">
                  Service {activeServiceIdx + 1} / {selectedServices.length}
                </p>
                <h2 className="font-display text-xl">
                  {lang === "fr" ? activeService.title_fr : activeService.title_en}
                </h2>
              </div>
              {selectedServices.length > 1 && (
                <div className="flex gap-1.5">
                  {selectedServices.map((_, i) => (
                    <div
                      key={i}
                      className={`h-2 rounded-full transition-all
                        ${i === activeServiceIdx ? "bg-ink w-4" :
                          i < activeServiceIdx    ? "bg-accent w-2" : "bg-ink/15 w-2"}`}
                    />
                  ))}
                </div>
              )}
            </div>

            {questions.length === 0 ? (
              <div className="bg-peach/40 rounded-3xl p-8 mb-6 text-center">
                <p className="text-ink/50 text-sm">Aucune question spécifique pour ce service.</p>
              </div>
            ) : (
              <div className="bg-peach/40 rounded-3xl p-6 mb-6">
                {questions.map((q) => (
                  <DynamicQuestion
                    key={q.id}
                    question={q}
                    value={getAnswer(q.id)}
                    onChange={(v) => setAnswer(q.id, v)}
                    lang={lang}
                  />
                ))}
              </div>
            )}

            <div className="flex justify-between">
              <button type="button" onClick={prevService} className="btn-outline">
                <ChevronLeft size={16} />Retour
              </button>
              <button type="button" onClick={nextService} className="btn-primary">
                {activeServiceIdx < selectedServices.length - 1
                  ? "Service suivant" : "Mes informations"}
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* ── ÉTAPE 2 : Informations personnelles ──────────── */}
        {step === 2 && (
          <form onSubmit={handleInfoSubmit} noValidate className="animate-fade-up">
            <h2 className="font-display text-2xl mb-6 text-center">Vos informations</h2>

            <div className="bg-peach/40 rounded-3xl p-6 mb-6 space-y-4">

              <div className="grid sm:grid-cols-2 gap-3">

                {/* Nom complet — bloque chiffres */}
                <Field error={touched.full_name && fieldErrors.full_name}>
                  <div className="relative">
                    <User size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/30 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Nom complet *"
                      value={form.full_name}
                      onChange={setName}
                      onBlur={onBlur("full_name")}
                      className={inputCls("full_name")}
                    />
                  </div>
                </Field>

                {/* Email */}
                <Field error={touched.email && fieldErrors.email}>
                  <div className="relative">
                    <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/30 pointer-events-none" />
                    <input
                      type="email"
                      placeholder="Email *"
                      value={form.email}
                      onChange={set("email")}
                      onBlur={onBlur("email")}
                      className={inputCls("email")}
                    />
                  </div>
                </Field>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">

                {/* Téléphone — bloque lettres */}
                <Field error={touched.phone && fieldErrors.phone} hint="Chiffres uniquement">
                  <div className="relative">
                    <Phone size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/30 pointer-events-none" />
                    <input
                      type="tel"
                      placeholder="Téléphone"
                      value={form.phone}
                      onChange={setPhone}
                      onBlur={onBlur("phone")}
                      className={inputCls("phone")}
                    />
                  </div>
                </Field>

                {/* Entreprise */}
                <Field error={touched.company && fieldErrors.company}>
                  <div className="relative">
                    <Building2 size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/30 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Entreprise"
                      value={form.company}
                      onChange={set("company")}
                      onBlur={onBlur("company")}
                      className={inputCls("company")}
                    />
                  </div>
                </Field>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">

                {/* Budget — chiffres uniquement */}
                <Field error={touched.budget && fieldErrors.budget} hint="Montant en DT">
                  <div className="relative">
                    <Wallet size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/30 pointer-events-none" />
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="Budget estimé (DT)"
                      value={form.budget}
                      onChange={setBudget}
                      onBlur={onBlur("budget")}
                      className={inputCls("budget")}
                    />
                  </div>
                </Field>

                {/* Délai */}
                <Field error={touched.deadline && fieldErrors.deadline}>
                  <div className="relative">
                    <Clock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/30 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Délai souhaité"
                      value={form.deadline}
                      onChange={set("deadline")}
                      onBlur={onBlur("deadline")}
                      className={inputCls("deadline")}
                    />
                  </div>
                </Field>
              </div>

              {/* Message avec compteur */}
              <Field error={touched.message && fieldErrors.message}>
                <div className="relative">
                  <MessageSquare size={15} className="absolute left-4 top-4 text-ink/30 pointer-events-none" />
                  <textarea
                    rows={4}
                    placeholder="Informations complémentaires sur votre projet…"
                    value={form.message}
                    onChange={setMessage}
                    onBlur={onBlur("message")}
                    className={`w-full pl-10 pr-5 py-3 rounded-2xl bg-peach text-sm resize-none
                      focus:outline-none focus:ring-2 transition
                      ${fieldErrors.message && touched.message
                        ? "ring-2 ring-red-400/50 bg-red-50/30"
                        : "focus:ring-accent/30"
                      }`}
                  />
                  <span className={`absolute bottom-2.5 right-4 text-xs pointer-events-none
                    ${form.message.length > 1800 ? "text-red-400" : "text-ink/25"}`}>
                    {form.message.length}/2000
                  </span>
                </div>
              </Field>

            </div>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => {
                  const hasQuestions = selectedServices.some((s) => s.questions?.length > 0);
                  if (hasQuestions) {
                    setStep(1);
                    setActiveServiceIdx(selectedServices.length - 1);
                  } else {
                    setStep(0);
                  }
                }}
                className="btn-outline"
              >
                <ChevronLeft size={16} />Retour
              </button>
              <button type="submit" className="btn-primary px-10">
                Vérifier et envoyer
                <ChevronRight size={16} />
              </button>
            </div>
          </form>
        )}

        {/* ── ÉTAPE 3 : Récapitulatif ───────────────────────── */}
        {step === 3 && (
          <form onSubmit={submit} className="animate-fade-up">
            <h2 className="font-display text-2xl mb-6 text-center">
              Récapitulatif de votre demande
            </h2>

            {/* Services sélectionnés */}
            <div className="bg-peach/40 rounded-3xl p-6 mb-4">
              <p className="text-xs font-semibold tracking-widest uppercase text-ink/40 mb-3">Services</p>
              <div className="flex flex-wrap gap-2">
                {selectedServices.map((s) => (
                  <span key={s.id} className="flex items-center gap-1.5 bg-ink text-cream
                    px-3 py-1.5 rounded-full text-xs font-medium">
                    {lang === "fr" ? s.title_fr : s.title_en}
                  </span>
                ))}
              </div>
            </div>

            {/* Réponses par service */}
            {selectedServices.map((s) => {
              const answers  = serviceAnswers[s.id] || {};
              const qs       = s.questions || [];
              const hasAnswers = qs.some((q) => {
                const v = answers[q.id];
                return v && (Array.isArray(v) ? v.length > 0 : String(v).trim() !== "");
              });
              if (!hasAnswers) return null;
              return (
                <div key={s.id} className="bg-peach/40 rounded-3xl p-6 mb-4">
                  <p className="text-xs font-semibold tracking-widest uppercase text-ink/40 mb-3">
                    {lang === "fr" ? s.title_fr : s.title_en}
                  </p>
                  <div className="space-y-2">
                    {qs.map((q) => {
                      const ans = answers[q.id];
                      if (!ans || (Array.isArray(ans) && ans.length === 0)) return null;
                      if (typeof ans === "string" && ans.trim() === "") return null;
                      const display = Array.isArray(ans) ? ans.join(", ") : String(ans);
                      const label   = lang === "fr" ? q.label_fr : q.label_en;
                      return (
                        <div key={q.id} className="flex gap-2 text-sm">
                          <span className="text-ink/40 shrink-0">{label} :</span>
                          <span className="font-medium text-ink">{display}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Coordonnées */}
            <div className="bg-peach/40 rounded-3xl p-6 mb-6">
              <p className="text-xs font-semibold tracking-widest uppercase text-ink/40 mb-3">
                Vos coordonnées
              </p>
              <div className="grid sm:grid-cols-2 gap-2 text-sm">
                {[
                  ["Nom",        form.full_name],
                  ["Email",      form.email],
                  ["Téléphone",  form.phone],
                  ["Entreprise", form.company],
                  ["Budget",     form.budget ? `${form.budget} DT` : ""],
                  ["Délai",      form.deadline],
                ].filter(([, v]) => v).map(([label, val]) => (
                  <div key={label} className="flex gap-2">
                    <span className="text-ink/40 shrink-0">{label} :</span>
                    <span className="font-medium text-ink">{val}</span>
                  </div>
                ))}
              </div>
              {form.message && (
                <p className="text-sm mt-3 pt-3 border-t border-ink/10 text-ink/60">
                  {form.message}
                </p>
              )}
            </div>

            {/* CTA final */}
            <div className="bg-ink text-cream p-6 rounded-3xl flex flex-col sm:flex-row
              justify-between items-center gap-4">
              <div>
                <p className="font-display text-xl">Tout est prêt !</p>
                <p className="text-sm opacity-60 mt-1">
                  Votre devis détaillé sera envoyé à <b>{form.email}</b>
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-3 rounded-full border border-cream/20 text-sm hover:bg-cream/10 transition"
                >
                  Modifier
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-8 py-3 bg-accent rounded-full
                    font-medium hover:bg-accent/80 transition disabled:opacity-50"
                >
                  {loading
                    ? <><Loader2 size={15} className="animate-spin" />Envoi…</>
                    : <><Send size={15} />Envoyer →</>
                  }
                </button>
              </div>
            </div>
          </form>
        )}

      </div>
    </section>
  );
}