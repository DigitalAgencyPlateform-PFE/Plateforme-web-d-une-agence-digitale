// ============================================================
//  Nova Digital — components/Newsletter.jsx
//  Formulaire d'abonnement newsletter côté visiteur
// ============================================================

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle, Loader2 } from "lucide-react";
import api from "../utils/api.js";
import toast from "react-hot-toast";

export default function Newsletter() {
  const { t } = useTranslation();
  const [email, setEmail]     = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await api.post("/newsletter", { email });
      setDone(true);
      setEmail("");
      toast.success(t("newsletter.success") || "Inscription confirmée !");
    } catch (err) {
      const msg = err?.response?.data?.error;
      if (msg?.includes("déjà abonné")) {
        toast("Vous êtes déjà abonné(e) 😊", { icon: "ℹ️" });
      } else {
        toast.error(msg || "Erreur lors de l'inscription.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="flex items-center gap-2 px-5 py-3 bg-cream/10 rounded-full text-cream text-sm font-medium">
        <CheckCircle size={16} className="text-accent shrink-0" />
        {t("newsletter.successMessage") || "Merci, vous êtes abonné(e) !"}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t("newsletter.placeholder") || "Votre adresse email"}
        disabled={loading}
        className="flex-1 px-4 py-3 rounded-full bg-cream/10 text-cream placeholder:text-cream/50
          focus:outline-none focus:bg-cream/15 disabled:opacity-50 transition-all"
      />
      <button
        type="submit"
        disabled={loading}
        className="px-5 py-3 bg-accent text-cream rounded-full font-medium hover:bg-accent-light
          transition disabled:opacity-50 flex items-center gap-1.5"
      >
        {loading ? <Loader2 size={16} className="animate-spin" /> : "→"}
      </button>
    </form>
  );
}