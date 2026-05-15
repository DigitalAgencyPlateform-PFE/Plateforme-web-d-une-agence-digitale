// ============================================================
//  Nova Digital — pages/admin/AdminNewsletter.jsx
//  Gestion abonnés + envoi de campagne emailing
// ============================================================

import { useEffect, useState, useCallback } from "react";
import {
  Mail, Trash2, Send, Users, UserCheck, UserX,
  ToggleLeft, ToggleRight, Search, X, AlertCircle,
  CheckCircle, RefreshCw, Megaphone, ChevronDown, ChevronUp,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../utils/api.js";

// ─── Badge statut ─────────────────────────────────────────────────────────────
function StatusBadge({ active }) {
  return active ? (
    <span className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600">
      <UserCheck size={11} /> Actif
    </span>
  ) : (
    <span className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-red-50 text-red-400">
      <UserX size={11} /> Inactif
    </span>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className={`bg-cream-dark rounded-2xl px-5 py-4 flex items-center gap-4 border border-transparent ${color}`}>
      <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-cream shrink-0">
        <Icon size={20} className="text-accent" />
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-ink">{value}</p>
        <p className="text-xs text-olive font-medium">{label}</p>
      </div>
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function AdminNewsletter() {
  const [subscribers, setSubscribers] = useState([]);
  const [stats, setStats]             = useState({ total: 0, active: 0, inactive: 0 });
  const [search, setSearch]           = useState("");
  const [filterActive, setFilterActive] = useState("all"); // "all" | "active" | "inactive"
  const [loading, setLoading]         = useState(false);

  // Campagne
  const [showCampaign, setShowCampaign] = useState(false);
  const [campaign, setCampaign]         = useState({ subject: "", content: "" });
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [campaignResult, setCampaignResult]   = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [subRes, statsRes] = await Promise.all([
        api.get("/newsletter"),
        api.get("/newsletter/stats"),
      ]);
      setSubscribers(subRes.data);
      setStats(statsRes.data);
    } catch {
      toast.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // Filtrage local
  const filtered = subscribers.filter((s) => {
    const matchSearch = s.email.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filterActive === "all"      ? true :
      filterActive === "active"   ? s.active :
      /* inactive */                !s.active;
    return matchSearch && matchFilter;
  });

  // Toggle actif/inactif
  const toggleSub = async (sub) => {
    try {
      const res = await api.patch(`/newsletter/${sub.id}/toggle`);
      setSubscribers((prev) => prev.map((s) => (s.id === sub.id ? res.data : s)));
      setStats((st) => ({
        ...st,
        active:   st.active   + (res.data.active ? 1 : -1),
        inactive: st.inactive + (res.data.active ? -1 : 1),
      }));
      toast.success(res.data.active ? "Abonné réactivé" : "Abonné désactivé");
    } catch {
      toast.error("Erreur");
    }
  };

  // Suppression
  const deleteSub = async (id) => {
    if (!confirm("Supprimer cet abonné définitivement ?")) return;
    try {
      await api.delete(`/newsletter/${id}`);
      setSubscribers((prev) => prev.filter((s) => s.id !== id));
      setStats((st) => ({ ...st, total: st.total - 1 }));
      toast.success("Abonné supprimé");
    } catch {
      toast.error("Erreur suppression");
    }
  };

  // Envoi campagne
  const sendCampaign = async () => {
    if (!campaign.subject.trim() || !campaign.content.trim()) {
      toast.error("L'objet et le contenu sont obligatoires.");
      return;
    }
    if (!confirm(`Envoyer cette campagne à ${stats.active} abonné(s) actif(s) ?`)) return;

    setSendingCampaign(true);
    setCampaignResult(null);
    try {
      const res = await api.post("/newsletter/campaign", {
        subject: campaign.subject,
        content: campaign.content,
      });
      setCampaignResult(res.data);
      toast.success(res.data.message);
      setCampaign({ subject: "", content: "" });
    } catch (err) {
      toast.error(err?.response?.data?.error || "Erreur lors de l'envoi");
    } finally {
      setSendingCampaign(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream p-8">

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink tracking-tight">Newsletter</h1>
          <p className="text-olive mt-1 text-sm">Gérez vos abonnés et envoyez des campagnes</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadAll}
            disabled={loading}
            className="p-2.5 bg-cream-dark hover:bg-peach text-olive rounded-xl transition-all"
            title="Rafraîchir"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            onClick={() => { setShowCampaign((v) => !v); setCampaignResult(null); }}
            className="flex items-center gap-2 px-5 py-3 bg-accent hover:bg-accent-light text-white font-semibold rounded-2xl shadow-lg shadow-accent/30 transition-all hover:shadow-xl hover:-translate-y-0.5"
          >
            <Megaphone size={16} />
            Nouvelle campagne
            {showCampaign ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* ── STATS ── */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Total abonnés"  value={stats.total}    icon={Users}     color="" />
        <StatCard label="Actifs"         value={stats.active}   icon={UserCheck} color="hover:border-emerald-200" />
        <StatCard label="Inactifs"       value={stats.inactive} icon={UserX}     color="hover:border-red-200" />
      </div>

      {/* ── PANEL CAMPAGNE ── */}
      {showCampaign && (
        <div className="bg-cream-dark border border-accent/20 rounded-3xl p-6 mb-8 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center shadow-md shadow-accent/30">
              <Send size={16} className="text-white" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Envoyer une campagne</h2>
              <p className="text-xs text-olive">
                Sera envoyée à <b>{stats.active}</b> abonné(s) actif(s)
              </p>
            </div>
          </div>

          {/* Résultat du dernier envoi */}
          {campaignResult && (
            <div className={`flex items-start gap-3 p-4 rounded-2xl mb-5 ${
              campaignResult.failed > 0 ? "bg-orange-50 border border-orange-200" : "bg-emerald-50 border border-emerald-200"
            }`}>
              {campaignResult.failed > 0
                ? <AlertCircle size={18} className="text-orange-500 shrink-0 mt-0.5" />
                : <CheckCircle size={18} className="text-emerald-500 shrink-0 mt-0.5" />
              }
              <div>
                <p className="text-sm font-semibold text-ink">{campaignResult.message}</p>
                <p className="text-xs text-olive mt-0.5">
                  ✅ {campaignResult.sent} envoyé(s)
                  {campaignResult.failed > 0 && <> · ❌ {campaignResult.failed} échec(s)</>}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {/* Objet */}
            <div>
              <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">
                Objet de l'email *
              </label>
              <input
                value={campaign.subject}
                onChange={(e) => setCampaign({ ...campaign, subject: e.target.value })}
                placeholder="Entrez le sujet de l’email"
                className="w-full px-4 py-3 bg-cream border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm"
              />
            </div>

            {/* Contenu HTML */}
            <div>
              <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">
                Contenu (HTML autorisé) *
              </label>
              <textarea
                rows={8}
                value={campaign.content}
                onChange={(e) => setCampaign({ ...campaign, content: e.target.value })}
                placeholder={`Écrivez le contenu de l’email à envoyer aux abonnés`}
                className="w-full px-4 py-3 bg-cream border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm font-mono resize-none"
              />
              <p className="text-xs text-olive/60 mt-1.5">
                HTML supporté. Un lien de désabonnement sera automatiquement ajouté en bas de l'email.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => { setShowCampaign(false); setCampaign({ subject: "", content: "" }); setCampaignResult(null); }}
                className="px-5 py-2.5 rounded-xl bg-cream hover:bg-peach text-ink-soft font-semibold border border-cream-dark transition-all text-sm"
              >
                Annuler
              </button>
              <button
                onClick={sendCampaign}
                disabled={sendingCampaign || stats.active === 0}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-light text-white font-semibold shadow-lg shadow-accent/30 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sendingCampaign ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Envoi en cours…
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    Envoyer à {stats.active} abonné(s)
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FILTRES & RECHERCHE ── */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        {/* Recherche */}
        <div className="relative flex-1">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-olive/50" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par email…"
            className="w-full pl-10 pr-10 py-2.5 bg-cream-dark rounded-xl text-sm text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 transition-all"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-olive hover:text-ink">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filtre statut */}
        <div className="flex gap-2">
          {[
            { key: "all",      label: `Tous (${subscribers.length})` },
            { key: "active",   label: `Actifs (${stats.active})` },
            { key: "inactive", label: `Inactifs (${stats.inactive})` },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilterActive(key)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all
                ${filterActive === key
                  ? "bg-ink text-cream shadow-sm"
                  : "bg-cream-dark text-olive hover:bg-peach"
                }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── LISTE ABONNÉS ── */}
      <div className="space-y-2">
        {loading && (
          <div className="flex items-center justify-center py-16">
            <svg className="animate-spin h-6 w-6 text-accent" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 bg-cream-dark rounded-2xl flex items-center justify-center mb-3">
              <Mail size={24} className="text-accent" />
            </div>
            <h3 className="font-display font-bold text-ink mb-1">
              {search ? "Aucun résultat" : "Aucun abonné"}
            </h3>
            <p className="text-sm text-olive">
              {search ? `Aucune adresse ne correspond à "${search}"` : "Les inscriptions depuis le site apparaîtront ici"}
            </p>
          </div>
        )}

        {!loading && filtered.map((sub) => (
          <div
            key={sub.id}
            className={`group flex items-center justify-between px-5 py-3.5 rounded-2xl border transition-all duration-200
              ${sub.active
                ? "bg-cream-dark hover:bg-peach border-transparent hover:border-accent/20 hover:shadow-sm"
                : "bg-cream-dark/50 border-dashed border-ink/10 opacity-70"
              }`}
          >
            {/* Email + date */}
            <div className="flex items-center gap-4">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0
                ${sub.active ? "bg-accent/10 text-accent" : "bg-cream text-olive"}`}>
                <Mail size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">{sub.email}</p>
                <p className="text-xs text-olive mt-0.5">
                  Inscrit le {new Date(sub.created_at).toLocaleDateString("fr-FR", {
                    day: "numeric", month: "long", year: "numeric"
                  })}
                </p>
              </div>
            </div>

            {/* Droite : badge + actions */}
            <div className="flex items-center gap-3">
              <StatusBadge active={sub.active} />

              <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => toggleSub(sub)}
                  className={`p-2 rounded-xl transition-all
                    ${sub.active
                      ? "bg-cream hover:bg-orange-100 hover:text-orange-500 text-olive"
                      : "bg-cream hover:bg-emerald-100 hover:text-emerald-600 text-olive"
                    }`}
                  title={sub.active ? "Désactiver" : "Réactiver"}
                >
                  {sub.active ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                </button>
                <button
                  onClick={() => deleteSub(sub.id)}
                  className="p-2 bg-cream hover:bg-red-500 hover:text-white text-red-400 rounded-xl transition-all"
                  title="Supprimer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Compteur résultats */}
      {!loading && filtered.length > 0 && (
        <p className="text-xs text-olive/60 text-center mt-6">
          {filtered.length} abonné{filtered.length > 1 ? "s" : ""} affiché{filtered.length > 1 ? "s" : ""}
          {search && ` pour "${search}"`}
        </p>
      )}
    </div>
  );
}