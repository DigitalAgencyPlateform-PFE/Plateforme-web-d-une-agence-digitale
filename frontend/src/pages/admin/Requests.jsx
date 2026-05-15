// ============================================================
//  Nova Digital — pages/admin/Requests.jsx
//  Devis + RDV + Messages + Newsletter (aperçu rapide)
// ============================================================

import { useState, useEffect } from "react";
import {
  Check, X, Trash2, Eye, EyeOff,
  Mail, Users, UserCheck, Megaphone,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../utils/api.js";

// ─── Badge statut ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const colors = {
    new:         "bg-blue-100 text-blue-700",
    pending:     "bg-yellow-100 text-yellow-700",
    confirmed:   "bg-green-100 text-green-700",
    refused:     "bg-red-100 text-red-700",
    in_progress: "bg-purple-100 text-purple-700",
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[status] || "bg-cream text-ink/60"}`}>
      {status}
    </span>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function Requests() {
  const [tab, setTab]           = useState("quotes");
  const [quotes, setQuotes]     = useState([]);
  const [appts, setAppts]       = useState([]);
  const [contacts, setContacts] = useState([]);
  const [nlStats, setNlStats]   = useState({ total: 0, active: 0 });
  const [nlSubs, setNlSubs]     = useState([]);
  const [expanded, setExpanded] = useState(null);

  const load = () => {
    api.get("/quotes").then((r) => setQuotes(r.data)).catch(() => {});
    api.get("/appointments").then((r) => setAppts(r.data)).catch(() => {});
    api.get("/contact").then((r) => setContacts(r.data)).catch(() => {});
    api.get("/newsletter/stats").then((r) => setNlStats(r.data)).catch(() => {});
    api.get("/newsletter").then((r) => setNlSubs(r.data.slice(0, 10))).catch(() => {}); // aperçu 10 derniers
  };

  useEffect(() => { load(); }, []);

  // ── Devis ────────────────────────────────────────────────────────────────────
  const updateQuote = async (id, status) => {
    try {
      await api.put(`/quotes/${id}/status`, { status });
      setQuotes((qs) => qs.map((q) => (q.id === id ? { ...q, status } : q)));
      toast.success(status === "confirmed" ? "Devis confirmé — email envoyé ✅" : "Devis refusé — email envoyé ❌");
    } catch (err) {
      toast.error(err?.response?.data?.error || "Erreur");
    }
  };

  const deleteQuote = async (id) => {
    if (!confirm("Supprimer ce devis définitivement ?")) return;
    try {
      await api.delete(`/quotes/${id}`);
      setQuotes((qs) => qs.filter((q) => q.id !== id));
      toast.success("Devis supprimé");
    } catch { toast.error("Erreur lors de la suppression"); }
  };

  // ── RDV ──────────────────────────────────────────────────────────────────────
  const updateAppt = async (id, status) => {
    try {
      await api.put(`/appointments/${id}/status`, { status });
      setAppts((as) => as.map((a) => (a.id === id ? { ...a, status } : a)));
      toast.success(status === "confirmed" ? "RDV confirmé — email envoyé ✅" : "RDV refusé — email envoyé ❌");
    } catch (err) {
      toast.error(err?.response?.data?.error || "Erreur");
    }
  };

  const deleteAppt = async (id) => {
    if (!confirm("Supprimer ce rendez-vous définitivement ?")) return;
    try {
      await api.delete(`/appointments/${id}`);
      setAppts((as) => as.filter((a) => a.id !== id));
      toast.success("Rendez-vous supprimé");
    } catch { toast.error("Erreur lors de la suppression"); }
  };

  // ── Messages ──────────────────────────────────────────────────────────────────
  const deleteContact = async (id) => {
    if (!confirm("Supprimer ce message définitivement ?")) return;
    try {
      await api.delete(`/contact/${id}`);
      setContacts((cs) => cs.filter((c) => c.id !== id));
      toast.success("Message supprimé");
    } catch { toast.error("Erreur lors de la suppression"); }
  };

  const toggleRead = async (c) => {
    try {
      const res = await api.put(`/contact/${c.id}/read`, { read_flag: !c.read_flag });
      setContacts((cs) => cs.map((x) => (x.id === c.id ? { ...x, read_flag: res.data.read_flag } : x)));
    } catch { toast.error("Erreur"); }
  };

  // ── Newsletter : toggle + delete rapide depuis cet onglet ────────────────────
  const toggleNl = async (sub) => {
    try {
      const res = await api.patch(`/newsletter/${sub.id}/toggle`);
      setNlSubs((prev) => prev.map((s) => (s.id === sub.id ? res.data : s)));
      setNlStats((st) => ({
        ...st,
        active: st.active + (res.data.active ? 1 : -1),
      }));
      toast.success(res.data.active ? "Réactivé" : "Désactivé");
    } catch { toast.error("Erreur"); }
  };

  const deleteNl = async (id) => {
    if (!confirm("Supprimer cet abonné ?")) return;
    try {
      await api.delete(`/newsletter/${id}`);
      setNlSubs((prev) => prev.filter((s) => s.id !== id));
      setNlStats((st) => ({ ...st, total: st.total - 1 }));
      toast.success("Abonné supprimé");
    } catch { toast.error("Erreur"); }
  };

  const unreadCount = contacts.filter((c) => !c.read_flag).length;

  const tabs = [
    { key: "quotes",    label: `Devis`,           count: quotes.length },
    { key: "appts",     label: `RDV`,             count: appts.length },
    { key: "contacts",  label: `Messages`,        count: contacts.length, badge: unreadCount },
    { key: "newsletter",label: `Newsletter`,      count: nlStats.total },
  ];

  return (
    <div>
      <h1 className="font-display text-4xl font-bold text-ink tracking-tight mb-7">Demandes</h1>

      {/* Onglets */}
      <div className="flex gap-2 mb-7 flex-wrap">
        {tabs.map(({ key, label, count, badge }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium transition-all
              ${tab === key ? "bg-ink text-cream shadow-sm" : "bg-peach hover:bg-cream-dark text-ink/70"}`}
          >
            {label}
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold
              ${tab === key ? "bg-cream/20 text-cream" : "bg-cream text-ink/60"}`}>
              {count}
            </span>
            {badge > 0 && (
              <span className="w-2 h-2 rounded-full bg-accent" title={`${badge} non lu(s)`} />
            )}
          </button>
        ))}
      </div>

      {/* ─── DEVIS ─── */}
      {tab === "quotes" && (
        <div className="space-y-3">
          {quotes.length === 0 && (
            <p className="text-ink/50 text-center py-12">Aucune demande de devis.</p>
          )}
          {quotes.map((q) => (
            <div key={q.id} className="bg-peach rounded-2xl p-5">
              <div className="flex justify-between items-start flex-wrap gap-3">
                <div>
                  <p className="font-display text-lg text-ink">
                    {q.full_name}
                    <span className="text-sm text-ink/60 font-normal ml-2">— {q.email}</span>
                  </p>
                  <p className="text-sm mt-1">
                    Total : <b className="text-accent">{Number(q.total_price).toFixed(2)} DT</b>
                    {q.company && <span className="text-ink/60"> · {q.company}</span>}
                    <span className="ml-2"><StatusBadge status={q.status} /></span>
                  </p>
                  <p className="text-xs text-ink/50 mt-1">
                    {new Date(q.created_at).toLocaleString("fr-FR")}
                    {q.deadline && <> · Délai : {q.deadline}</>}
                  </p>
                </div>
                <div className="flex gap-2 items-center">
                  {q.status !== "confirmed" && (
                    <button onClick={() => updateQuote(q.id, "confirmed")}
                      className="p-2 bg-green-100 text-green-700 hover:bg-green-200 rounded-full transition" title="Confirmer">
                      <Check size={14} />
                    </button>
                  )}
                  {q.status !== "refused" && (
                    <button onClick={() => updateQuote(q.id, "refused")}
                      className="p-2 bg-red-100 text-red-700 hover:bg-red-200 rounded-full transition" title="Refuser">
                      <X size={14} />
                    </button>
                  )}
                  <button onClick={() => deleteQuote(q.id)}
                    className="p-2 bg-accent text-cream hover:opacity-80 rounded-full transition" title="Supprimer">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {q.message && (
                <div className="mt-3 pt-3 border-t border-ink/10">
                  <p className="text-sm text-ink/70">{q.message}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ─── RENDEZ-VOUS ─── */}
      {tab === "appts" && (
        <div className="space-y-3">
          {appts.length === 0 && (
            <p className="text-ink/50 text-center py-12">Aucun rendez-vous.</p>
          )}
          {appts.map((a) => (
            <div key={a.id} className="bg-peach rounded-2xl p-5">
              <div className="flex justify-between items-start flex-wrap gap-3">
                <div>
                  <p className="font-display text-lg text-ink">
                    {a.full_name}
                    <span className="text-sm text-ink/60 font-normal ml-2">— {a.email}</span>
                  </p>
                  <p className="text-sm mt-1">
                    {a.subject || "Sujet non précisé"}
                    <span className="ml-2"><StatusBadge status={a.status} /></span>
                  </p>
                  <p className="text-xs text-ink/50 mt-1">
                    📅 {new Date(a.date_time).toLocaleString("fr-FR")}
                    {a.phone && <> · 📞 {a.phone}</>}
                  </p>
                </div>
                <div className="flex gap-2 items-center">
                  {a.status !== "confirmed" && (
                    <button onClick={() => updateAppt(a.id, "confirmed")}
                      className="p-2 bg-green-100 text-green-700 hover:bg-green-200 rounded-full transition" title="Confirmer">
                      <Check size={14} />
                    </button>
                  )}
                  {a.status !== "refused" && (
                    <button onClick={() => updateAppt(a.id, "refused")}
                      className="p-2 bg-red-100 text-red-700 hover:bg-red-200 rounded-full transition" title="Refuser">
                      <X size={14} />
                    </button>
                  )}
                  <button onClick={() => deleteAppt(a.id)}
                    className="p-2 bg-accent text-cream hover:opacity-80 rounded-full transition" title="Supprimer">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {a.notes && (
                <div className="mt-3 pt-3 border-t border-ink/10">
                  <p className="text-sm text-ink/70">{a.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ─── MESSAGES ─── */}
      {tab === "contacts" && (
        <div className="space-y-3">
          {contacts.length === 0 && (
            <p className="text-ink/50 text-center py-12">Aucun message.</p>
          )}
          {contacts.map((c) => (
            <div key={c.id}
              className={`rounded-2xl p-5 transition ${
                c.read_flag ? "bg-peach/50" : "bg-peach border-l-4 border-accent"
              }`}
            >
              <div className="flex justify-between items-start flex-wrap gap-3">
                <div>
                  <p className="font-display text-lg text-ink flex items-center gap-2">
                    {c.full_name}
                    {!c.read_flag && (
                      <span className="text-xs bg-accent text-cream px-2 py-0.5 rounded-full">Nouveau</span>
                    )}
                  </p>
                  <p className="text-sm text-ink/60">
                    {c.email}
                    {c.subject && <> · <b>{c.subject}</b></>}
                  </p>
                  <p className="text-xs text-ink/50 mt-1">
                    {new Date(c.created_at).toLocaleString("fr-FR")}
                  </p>
                </div>
                <div className="flex gap-2 items-center">
                  <button onClick={() => setExpanded(expanded === c.id ? null : c.id)}
                    className="p-2 bg-cream hover:bg-cream-dark rounded-full transition"
                    title={expanded === c.id ? "Masquer" : "Voir le message"}>
                    {expanded === c.id ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <button onClick={() => toggleRead(c)}
                    className="p-2 bg-cream hover:bg-cream-dark rounded-full transition text-xs font-medium text-ink/60"
                    title={c.read_flag ? "Marquer non lu" : "Marquer lu"}>
                    {c.read_flag ? "Non lu" : "Lu"}
                  </button>
                  <button onClick={() => deleteContact(c.id)}
                    className="p-2 bg-accent text-cream hover:opacity-80 rounded-full transition" title="Supprimer">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {expanded === c.id && (
                <div className="mt-3 pt-3 border-t border-ink/10">
                  <p className="text-sm text-ink/80 whitespace-pre-wrap">{c.message}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ─── NEWSLETTER (aperçu rapide) ─── */}
      {tab === "newsletter" && (
        <div>
          {/* Stats rapides */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-peach rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-cream rounded-xl flex items-center justify-center">
                <Users size={18} className="text-accent" />
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-ink">{nlStats.total}</p>
                <p className="text-xs text-olive">Total abonnés</p>
              </div>
            </div>
            <div className="bg-peach rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-cream rounded-xl flex items-center justify-center">
                <UserCheck size={18} className="text-accent" />
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-ink">{nlStats.active}</p>
                <p className="text-xs text-olive">Actifs</p>
              </div>
            </div>
            <div className="bg-peach rounded-2xl p-4 flex items-center gap-3 col-span-2 sm:col-span-1">
              <div className="w-10 h-10 bg-cream rounded-xl flex items-center justify-center">
                <Megaphone size={18} className="text-accent" />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Gestion complète</p>
                <p className="text-xs text-olive">Via le menu Newsletter</p>
              </div>
            </div>
          </div>

          {/* Liste 10 derniers abonnés */}
          <p className="text-xs font-bold text-ink/40 uppercase tracking-widest mb-3">
            10 derniers abonnés
          </p>
          <div className="space-y-2">
            {nlSubs.length === 0 && (
              <p className="text-ink/50 text-center py-10">Aucun abonné pour l'instant.</p>
            )}
            {nlSubs.map((sub) => (
              <div key={sub.id}
                className={`group flex items-center justify-between px-4 py-3 rounded-xl border transition-all
                  ${sub.active
                    ? "bg-peach border-transparent hover:border-accent/20"
                    : "bg-peach/50 border-dashed border-ink/10 opacity-60"
                  }`}
              >
                <div className="flex items-center gap-3">
                  <Mail size={15} className="text-accent shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-ink">{sub.email}</p>
                    <p className="text-xs text-olive">
                      {new Date(sub.created_at).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full
                    ${sub.active ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-400"}`}>
                    {sub.active ? "Actif" : "Inactif"}
                  </span>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => toggleNl(sub)}
                      className="p-1.5 bg-cream hover:bg-orange-100 hover:text-orange-500 text-olive rounded-lg transition text-xs"
                      title={sub.active ? "Désactiver" : "Réactiver"}>
                      {sub.active ? "Off" : "On"}
                    </button>
                    <button onClick={() => deleteNl(sub.id)}
                      className="p-1.5 bg-cream hover:bg-red-500 hover:text-white text-red-400 rounded-lg transition">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {nlStats.total > 10 && (
            <p className="text-xs text-olive/60 text-center mt-4">
              +{nlStats.total - 10} autres abonnés — voir la page Newsletter complète
            </p>
          )}
        </div>
      )}
    </div>
  );
}