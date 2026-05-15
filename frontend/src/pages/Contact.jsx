import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail, Phone, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import api from "../utils/api.js";

// ── Validation helpers ────────────────────────────────────────────────────────

const RULES = {
  full_name: {
    required: true,
    validate: (v) => {
      if (!v.trim()) return "Le nom est obligatoire.";
      if (v.trim().length < 2) return "Le nom doit comporter au moins 2 caractères.";
      if (v.trim().length > 160) return "Le nom ne peut pas dépasser 160 caractères.";
      if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/.test(v.trim()))
        return "Le nom ne doit contenir que des lettres, espaces, tirets ou apostrophes.";
      return null;
    },
  },
  email: {
    required: true,
    validate: (v) => {
      if (!v.trim()) return "L'adresse email est obligatoire.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()))
        return "Adresse email invalide.";
      if (v.trim().length > 180) return "Email trop long (max 180 caractères).";
      return null;
    },
  },
  subject: {
    required: true,
    validate: (v) => {
      if (!v.trim()) return "Le sujet est obligatoire.";
      if (v.trim().length < 3) return "Le sujet doit comporter au moins 3 caractères.";
      if (v.trim().length > 220) return "Le sujet ne peut pas dépasser 220 caractères.";
      if (/^\d+$/.test(v.trim()))
        return "Le sujet ne peut pas être uniquement des chiffres.";
      return null;
    },
  },
  message: {
    required: true,
    validate: (v) => {
      if (!v.trim()) return "Le message est obligatoire.";
      if (v.trim().length < 10) return "Le message doit comporter au moins 10 caractères.";
      if (v.trim().length > 5000) return "Le message ne peut pas dépasser 5000 caractères.";
      return null;
    },
  },
};

const EMPTY = { full_name: "", email: "", subject: "", message: "" };

// ── Component ─────────────────────────────────────────────────────────────────

export default function Contact() {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);

  const validateField = (name, value) => {
    const rule = RULES[name];
    if (!rule) return null;
    return rule.validate(value);
  };

  const validateAll = () => {
    const errs = {};
    for (const [name, rule] of Object.entries(RULES)) {
      if (rule.required && !form[name].trim()) {
        errs[name] = "Ce champ est obligatoire.";
      } else {
        const msg = rule.validate(form[name]);
        if (msg) errs[name] = msg;
      }
    }
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let filtered = value;
    // Silently strip digits from full_name
    if (name === "full_name") filtered = value.replace(/[0-9]/g, "");
    setForm((prev) => ({ ...prev, [name]: filtered }));
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, filtered) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const allTouched = Object.keys(RULES).reduce((acc, k) => ({ ...acc, [k]: true }), {});
    setTouched(allTouched);
    const errs = validateAll();
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) {
      toast.error("Veuillez corriger les erreurs avant d'envoyer.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/contact", {
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      toast.success(t("contact.success"));
      setForm(EMPTY);
      setErrors({});
      setTouched({});
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        "Une erreur est survenue. Veuillez réessayer.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Same fieldClass logic as Appointment
  const fieldClass = (name) => {
    const base = "w-full px-5 py-3 bg-cream focus:outline-none focus:ring-2 transition";
    const rounded = name === "message" ? "rounded-2xl" : "rounded-full";
    if (touched[name] && errors[name])
      return `${base} ${rounded} ring-2 ring-red-400`;
    if (touched[name] && !errors[name] && form[name])
      return `${base} ${rounded} ring-2 ring-green-400`;
    return `${base} ${rounded}`;
  };

  return (
    <section className="section">
      <div className="container-x grid md:grid-cols-2 gap-16">

        {/* ── Left column: info + map ── */}
        <div>
          <span className="chip">{t("contact.tagline")}</span>
          <h1 className="display-xxl text-5xl md:text-6xl mt-4">{t("contact.title")}</h1>
          <div className="mt-10 space-y-6">
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-full bg-peach flex items-center justify-center">
                <Mail className="text-accent" />
              </div>
              <div>
                <p className="text-sm text-ink/60">Email</p>
                <p className="font-medium">contact@novadigital.tn</p>
              </div>
            </div>
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-full bg-peach flex items-center justify-center">
                <Phone className="text-accent" />
              </div>
              <div>
                <p className="text-sm text-ink/60">Téléphone</p>
                <p className="font-medium">+216 71 234 567</p>
              </div>
            </div>
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-full bg-peach flex items-center justify-center">
                <MapPin className="text-accent" />
              </div>
              <div>
                <p className="text-sm text-ink/60">Adresse</p>
                <p className="font-medium">Tunis, Tunisie</p>
              </div>
            </div>
          </div>
          <iframe
            title="map"
            className="w-full h-64 rounded-3xl mt-8 border-0"
            src="https://www.openstreetmap.org/export/embed.html?bbox=10.15,36.78,10.22,36.83&layer=mapnik"
          />
        </div>

        {/* ── Right column: form ── */}
        <form onSubmit={submit} noValidate className="bg-peach rounded-3xl p-10 space-y-4">

          {/* Full name */}
          <div>
            <input
              name="full_name"
              required
              placeholder={t("contact.name")}
              value={form.full_name}
              onChange={handleChange}
              onBlur={handleBlur}
              maxLength={160}
              className={fieldClass("full_name")}
              aria-invalid={!!errors.full_name}
              aria-describedby="err-full_name"
            />
            {touched.full_name && errors.full_name && (
              <p id="err-full_name" className="text-red-500 text-sm mt-1 ml-4">
                {errors.full_name}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <input
              name="email"
              required
              type="email"
              placeholder={t("contact.email")}
              value={form.email}
              onChange={handleChange}
              onBlur={handleBlur}
              maxLength={180}
              className={fieldClass("email")}
              aria-invalid={!!errors.email}
              aria-describedby="err-email"
            />
            {touched.email && errors.email && (
              <p id="err-email" className="text-red-500 text-sm mt-1 ml-4">
                {errors.email}
              </p>
            )}
          </div>

          {/* Subject */}
          <div>
            <input
              name="subject"
              required
              placeholder={t("contact.subject")}
              value={form.subject}
              onChange={handleChange}
              onBlur={handleBlur}
              maxLength={220}
              className={fieldClass("subject")}
              aria-invalid={!!errors.subject}
              aria-describedby="err-subject"
            />
            {touched.subject && errors.subject && (
              <p id="err-subject" className="text-red-500 text-sm mt-1 ml-4">
                {errors.subject}
              </p>
            )}
          </div>

          {/* Message */}
          <div>
            <textarea
              name="message"
              required
              rows={6}
              placeholder={t("contact.message")}
              value={form.message}
              onChange={handleChange}
              onBlur={handleBlur}
              maxLength={5000}
              className={fieldClass("message")}
              aria-invalid={!!errors.message}
              aria-describedby="err-message"
            />
            <div className="flex justify-between mt-1 px-1">
              {touched.message && errors.message ? (
                <p id="err-message" className="text-red-500 text-sm">
                  {errors.message}
                </p>
              ) : (
                <span />
              )}
              <span className="text-ink/40 text-xs">
                {form.message.length}/5000
              </span>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full justify-center disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Envoi en cours…" : t("contact.send")}
          </button>

        </form>
      </div>
    </section>
  );
}