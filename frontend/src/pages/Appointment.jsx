import { useState } from "react";
import { useTranslation } from "react-i18next";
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
  phone: {
    required: false,
    validate: (v) => {
      if (!v.trim()) return null;
      if (!/^[+\d\s\-().]{6,40}$/.test(v.trim()))
        return "Numéro de téléphone invalide (ex: +216 12 345 678).";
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
        return "Le sujet doit contenir du texte, pas uniquement des chiffres.";
      return null;
    },
  },
  date_time: {
    required: true,
    validate: (v) => {
      if (!v) return "La date et l'heure sont obligatoires.";
      const dt = new Date(v);
      if (isNaN(dt.getTime())) return "Date/heure invalide.";
      if (dt <= new Date()) return "Le rendez-vous doit être dans le futur.";
      return null;
    },
  },
  notes: {
    required: false,
    validate: (v) => {
      if (v && v.length > 2000) return "Les notes ne peuvent pas dépasser 2000 caractères.";
      return null;
    },
  },
};

const EMPTY = {
  full_name: "",
  email: "",
  phone: "",
  subject: "",
  date_time: "",
  notes: "",
};

// ── Component ─────────────────────────────────────────────────────────────────

export default function Appointment() {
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
        errs[name] = `Ce champ est obligatoire.`;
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
    if (name === "full_name") filtered = value.replace(/[0-9]/g, "");
    if (name === "phone") filtered = value.replace(/[^+\d\s\-().]/g, "");
    setForm((prev) => ({ ...prev, [name]: filtered }));
    if (touched[name]) {
      const msg = validateField(name, filtered);
      setErrors((prev) => ({ ...prev, [name]: msg }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const msg = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: msg }));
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
      await api.post("/appointments", {
        ...form,
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || undefined,
        subject: form.subject.trim(),
        notes: form.notes.trim() || undefined,
      });
      toast.success(t("appointment.success"));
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

  const fieldClass = (name) => {
    const base = "w-full px-5 py-3 bg-cream focus:outline-none focus:ring-2 transition";
    const rounded = name === "notes" ? "rounded-2xl" : "rounded-full";
    if (touched[name] && errors[name])
      return `${base} ${rounded} ring-2 ring-red-400`;
    if (touched[name] && !errors[name])
      return `${base} ${rounded} ring-2 ring-green-400`;
    return `${base} ${rounded}`;
  };

  const minDateTime = new Date(Date.now() + 60_000).toISOString().slice(0, 16);

  return (
    <section className="section">
      {/*
       * ✅ FIX : "container-x" forçait la pleine largeur et ignorait max-w-*.
       * Remplacé par "mx-auto w-full" + max-w explicite en style inline
       * pour garantir que Tailwind JIT ne purge pas la classe arbitraire.
       */}
      <div className="mx-auto w-full px-4" style={{ maxWidth: "800px" }}>

        {/* Header */}
        <div className="text-center mb-12">
          <span className="chip">{t("appointment.tagline")}</span>
          <h1 className="display-xxl text-5xl md:text-6xl mt-4">
            {t("appointment.title")}
          </h1>
          <p className="text-ink/70 mt-4">{t("appointment.subtitle")}</p>
        </div>

        {/* Form */}
        <form onSubmit={submit} noValidate className="bg-peach rounded-3xl p-8 space-y-4">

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

          {/* Phone */}
          <div>
            <input
              name="phone"
              placeholder={t("quote.phone") + " (optionnel)"}
              value={form.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              maxLength={40}
              className={fieldClass("phone")}
              aria-invalid={!!errors.phone}
              aria-describedby="err-phone"
            />
            {touched.phone && errors.phone && (
              <p id="err-phone" className="text-red-500 text-sm mt-1 ml-4">
                {errors.phone}
              </p>
            )}
          </div>

          {/* Subject */}
          <div>
            <input
              name="subject"
              required
              placeholder={t("appointment.subject")}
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

          {/* Date & time */}
          <div>
            <input
              name="date_time"
              required
              type="datetime-local"
              min={minDateTime}
              value={form.date_time}
              onChange={handleChange}
              onBlur={handleBlur}
              className={fieldClass("date_time")}
              aria-invalid={!!errors.date_time}
              aria-describedby="err-date_time"
            />
            {touched.date_time && errors.date_time && (
              <p id="err-date_time" className="text-red-500 text-sm mt-1 ml-4">
                {errors.date_time}
              </p>
            )}
          </div>

          {/* Notes */}
          <div>
            <textarea
              name="notes"
              rows={4}
              placeholder={t("appointment.notes") + " (optionnel)"}
              value={form.notes}
              onChange={handleChange}
              onBlur={handleBlur}
              maxLength={2000}
              className={fieldClass("notes")}
              aria-invalid={!!errors.notes}
              aria-describedby="err-notes"
            />
            <div className="flex justify-between mt-1 px-1">
              {touched.notes && errors.notes ? (
                <p id="err-notes" className="text-red-500 text-sm">
                  {errors.notes}
                </p>
              ) : (
                <span />
              )}
              <span className="text-ink/40 text-xs">
                {form.notes.length}/2000
              </span>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full justify-center disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Envoi en cours…" : t("appointment.submit")}
          </button>

        </form>
      </div>
    </section>
  );
}