// =====================================================
// Nova Digital — pages/admin/AdminRecruitment.jsx
// Gestion complète des candidatures côté admin
// =====================================================
// Dans App.jsx (routes admin) ajouter :
//   import AdminRecruitment from "./pages/admin/AdminRecruitment.jsx";
//   <Route path="/admin/recruitment" element={<AdminRecruitment />} />
// =====================================================

import { useEffect, useState } from "react";
import {
  Briefcase, Check, X, Eye, Trash2, Download,
  Search, ToggleLeft, ToggleRight,
  Plus, Edit, Users, Clock,
  CheckCircle, XCircle, FileText, Mail,
  MapPin, Phone, Linkedin, Globe, Calendar,
  ArrowLeft,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../utils/api.js";

const STATUS_CONFIG = {
  pending:  { label: "En attente", color: "bg-amber-100 text-amber-700",  icon: Clock       },
  reviewed: { label: "En cours",   color: "bg-blue-100 text-blue-700",    icon: Eye         },
  accepted: { label: "Accepté",    color: "bg-green-100 text-green-700",  icon: CheckCircle },
  refused:  { label: "Refusé",     color: "bg-red-100 text-red-700",      icon: XCircle     },
};

const TYPE_OPTIONS = ["CDI", "CDD", "Stage", "Freelance", "Alternance"];

// ─────────────────────────────────────────────────────
// Page principale
// ─────────────────────────────────────────────────────
export default function AdminRecruitment() {
  const [tab, setTab]                       = useState("applications");
  const [active, setActive]                 = useState(false);
  const [togglingActive, setTogglingActive] = useState(false);
  const [stats, setStats]                   = useState(null);

  // ── Applications ──
  const [applications, setApplications] = useState([]);
  const [total, setTotal]               = useState(0);
  const [page, setPage]                 = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch]             = useState("");
  const [loadingApps, setLoadingApps]   = useState(true);
  const [selected, setSelected]         = useState(null);

  // ── Offres ──
  const [offers, setOffers]               = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [offerModal, setOfferModal]       = useState(false);
  const [editingOffer, setEditingOffer]   = useState(null);
  const [offerForm, setOfferForm]         = useState({
    title: "", department: "", location: "", type: "CDI",
    description: "", requirements: "", active: true,
  });

  const LIMIT = 10;

  useEffect(() => { loadStatus(); loadStats(); }, []);

  useEffect(() => {
    if (tab === "applications") loadApplications();
    if (tab === "offers")       loadOffers();
  }, [tab, page, statusFilter, search]);

  const loadStatus = () =>
    api.get("/recruitment/status").then((r) => setActive(r.data.active)).catch(() => {});

  const loadStats = () =>
    api.get("/recruitment/stats").then((r) => setStats(r.data)).catch(() => {});

  const loadApplications = () => {
    setLoadingApps(true);
    api.get("/recruitment/applications", {
      params: { status: statusFilter, search, page, limit: LIMIT },
    })
      .then((r) => { setApplications(r.data.applications); setTotal(r.data.total); })
      .catch(() => toast.error("Erreur de chargement"))
      .finally(() => setLoadingApps(false));
  };

  const loadOffers = () => {
    setLoadingOffers(true);
    api.get("/recruitment/admin/offers")
      .then((r) => setOffers(r.data))
      .catch(() => toast.error("Erreur de chargement"))
      .finally(() => setLoadingOffers(false));
  };

  // ── Toggle recrutement ────────────────────────────
  const toggleRecruitment = async () => {
    setTogglingActive(true);
    try {
      const r = await api.put("/recruitment/toggle");
      setActive(r.data.active);
      toast.success(r.data.active ? "Recrutement activé ✅" : "Recrutement désactivé");
    } catch {
      toast.error("Erreur lors du changement");
    } finally {
      setTogglingActive(false);
    }
  };

  // ── Changer statut ────────────────────────────────
  const changeStatus = async (id, status, admin_notes = "") => {
    try {
      await api.put(`/recruitment/applications/${id}/status`, { status, admin_notes });
      toast.success("Statut mis à jour");
      loadApplications();
      loadStats();
      if (selected?.id === id) setSelected((s) => ({ ...s, status, admin_notes }));
    } catch {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  // ── Supprimer candidature ─────────────────────────
  const deleteApplication = async (id) => {
    if (!confirm("Supprimer cette candidature et ses fichiers ?")) return;
    try {
      await api.delete(`/recruitment/applications/${id}`);
      toast.success("Candidature supprimée");
      loadApplications();
      loadStats();
      if (selected?.id === id) setSelected(null);
    } catch {
      toast.error("Erreur suppression");
    }
  };

  // ── Téléchargement fichier (avec token JWT) ───────
  // window.open() ne peut pas envoyer le header Authorization
  // → on utilise api (Axios) avec responseType "blob"
  const downloadFile = async (type, id, originalName) => {
    try {
      const response = await api.get(`/recruitment/download/${type}/${id}`, {
        responseType: "blob",
      });

      const url     = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const link    = document.createElement("a");
      link.href     = url;
      link.download = originalName || `${type}-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Erreur lors du téléchargement");
    }
  };

  // ── CRUD Offres ───────────────────────────────────
  const openAddOffer = () => {
    setOfferForm({ title: "", department: "", location: "", type: "CDI", description: "", requirements: "", active: true });
    setEditingOffer(null);
    setOfferModal(true);
  };
  const openEditOffer = (offer) => {
    setOfferForm({ ...offer });
    setEditingOffer(offer.id);
    setOfferModal(true);
  };
  const saveOffer = async () => {
    if (!offerForm.title.trim()) { toast.error("Titre requis"); return; }
    try {
      if (editingOffer) {
        await api.put(`/recruitment/admin/offers/${editingOffer}`, offerForm);
        toast.success("Offre mise à jour");
      } else {
        await api.post("/recruitment/admin/offers", offerForm);
        toast.success("Offre créée");
      }
      setOfferModal(false);
      loadOffers();
    } catch {
      toast.error("Erreur lors de la sauvegarde");
    }
  };
  const deleteOffer = async (id) => {
    if (!confirm("Supprimer cette offre ?")) return;
    try {
      await api.delete(`/recruitment/admin/offers/${id}`);
      toast.success("Offre supprimée");
      loadOffers();
    } catch {
      toast.error("Erreur suppression");
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  // ── Vue détail ────────────────────────────────────
  if (selected) {
    return (
      <ApplicationDetail
        app={selected}
        onBack={() => setSelected(null)}
        onStatusChange={changeStatus}
        onDelete={deleteApplication}
        onDownload={downloadFile}
      />
    );
  }

  // ─────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-cream p-8">

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink">Recrutement</h1>
          <p className="text-ink/50 mt-1 text-sm">Gestion des candidatures et des offres</p>
        </div>
        <button
          onClick={toggleRecruitment}
          disabled={togglingActive}
          className={`flex items-center gap-3 px-5 py-3 rounded-2xl font-semibold transition-all
            border-2 ${active
              ? "bg-accent/10 border-accent text-accent hover:bg-accent hover:text-white"
              : "bg-ink/5 border-ink/20 text-ink/50 hover:bg-ink/10"
            } disabled:opacity-50`}
        >
          {active ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
          {active ? "Recrutement actif" : "Recrutement inactif"}
        </button>
      </div>

      {/* ── STATS ── */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: "Total",      value: stats.counts.total,    color: "text-ink"       },
            { label: "En attente", value: stats.counts.pending,  color: "text-amber-500" },
            { label: "En cours",   value: stats.counts.reviewed, color: "text-blue-500"  },
            { label: "Acceptés",   value: stats.counts.accepted, color: "text-green-500" },
            { label: "Refusés",    value: stats.counts.refused,  color: "text-red-500"   },
          ].map((s) => (
            <div key={s.label} className="bg-peach rounded-2xl p-4 text-center">
              <p className={`font-display text-3xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-ink/50 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── TABS ── */}
      <div className="flex gap-1 bg-peach p-1 rounded-2xl w-fit mb-8">
        {[
          { id: "applications", label: "Candidatures",   icon: Users     },
          { id: "offers",       label: "Offres d'emploi", icon: Briefcase },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all
                ${tab === t.id ? "bg-ink text-cream shadow" : "text-ink/50 hover:text-ink"}`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ══════════ TAB CANDIDATURES ══════════ */}
      {tab === "applications" && (
        <>
          {/* Filtres */}
          <div className="flex flex-wrap gap-3 mb-6">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/30" />
              <input
                type="text"
                placeholder="Rechercher…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="w-full pl-9 pr-4 py-2.5 bg-peach rounded-xl text-sm
                  focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="px-4 py-2.5 bg-peach rounded-xl text-sm focus:outline-none
                focus:ring-2 focus:ring-accent/30 appearance-none"
            >
              <option value="">Tous les statuts</option>
              {Object.entries(STATUS_CONFIG).map(([val, cfg]) => (
                <option key={val} value={val}>{cfg.label}</option>
              ))}
            </select>
          </div>

          {/* Liste */}
          {loadingApps ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-peach rounded-2xl p-5 animate-pulse h-20" />
              ))}
            </div>
          ) : applications.length === 0 ? (
            <div className="text-center py-20">
              <Users className="w-12 h-12 mx-auto mb-4 text-ink/20" />
              <p className="text-ink/40">Aucune candidature trouvée</p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => {
                const cfg = STATUS_CONFIG[app.status] || STATUS_CONFIG.pending;
                return (
                  <div
                    key={app.id}
                    className="group bg-peach hover:bg-ink rounded-2xl p-5 flex items-center
                      justify-between gap-4 transition-all duration-200 cursor-pointer hover:shadow-md"
                    onClick={() => setSelected(app)}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center
                        justify-center text-accent flex-shrink-0 group-hover:bg-accent/20">
                        <Users className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-ink group-hover:text-cream truncate">
                          {app.full_name}
                        </p>
                        <p className="text-xs text-ink/50 group-hover:text-cream/50 truncate">
                          {app.position_desired}
                          {app.job_offer?.title && ` — ${app.job_offer.title}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${cfg.color}`}>
                        {cfg.label}
                      </span>
                      <p className="text-xs text-ink/40 group-hover:text-cream/40 hidden md:block">
                        {new Date(app.created_at).toLocaleDateString("fr-FR")}
                      </p>
                      <div
                        className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {app.status !== "accepted" && (
                          <button
                            onClick={() => changeStatus(app.id, "accepted")}
                            className="p-2 rounded-lg hover:bg-green-500 hover:text-white text-green-400 transition"
                            title="Accepter"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        {app.status !== "refused" && (
                          <button
                            onClick={() => changeStatus(app.id, "refused")}
                            className="p-2 rounded-lg hover:bg-red-500 hover:text-white text-red-400 transition"
                            title="Refuser"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteApplication(app.id)}
                          className="p-2 rounded-lg hover:bg-red-500 hover:text-white text-cream/40 transition"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-8">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 rounded-xl bg-peach disabled:opacity-40 text-sm
                  font-medium hover:bg-ink/10 transition"
              >
                Précédent
              </button>
              <span className="text-sm text-ink/50">Page {page} / {totalPages}</span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 rounded-xl bg-peach disabled:opacity-40 text-sm
                  font-medium hover:bg-ink/10 transition"
              >
                Suivant
              </button>
            </div>
          )}
        </>
      )}

      {/* ══════════ TAB OFFRES ══════════ */}
      {tab === "offers" && (
        <>
          <div className="flex justify-end mb-6">
            <button
              onClick={openAddOffer}
              className="flex items-center gap-2 px-5 py-3 bg-accent hover:bg-accent-light
                text-white font-semibold rounded-2xl shadow-lg shadow-accent/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              Nouvelle offre
            </button>
          </div>

          {loadingOffers ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-peach rounded-2xl p-5 animate-pulse h-16" />
              ))}
            </div>
          ) : offers.length === 0 ? (
            <div className="text-center py-20">
              <Briefcase className="w-12 h-12 mx-auto mb-4 text-ink/20" />
              <p className="text-ink/40 mb-4">Aucune offre créée</p>
              <button onClick={openAddOffer} className="btn-primary">Créer une offre</button>
            </div>
          ) : (
            <div className="space-y-3">
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  className="group bg-peach hover:bg-ink rounded-2xl px-5 py-4 flex
                    justify-between items-center transition-all hover:shadow-md"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center
                      justify-center text-accent group-hover:bg-accent/20">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink group-hover:text-cream">{offer.title}</p>
                      <div className="flex gap-2 mt-0.5">
                        <span className="text-xs text-ink/50 group-hover:text-cream/50">{offer.type}</span>
                        {offer.location && (
                          <>
                            <span className="text-ink/30">·</span>
                            <span className="text-xs text-ink/50 group-hover:text-cream/50">{offer.location}</span>
                          </>
                        )}
                        {!offer.active && (
                          <span className="text-xs text-ink/30 italic group-hover:text-cream/30">Inactive</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEditOffer(offer)}
                      className="p-2.5 rounded-xl bg-cream/10 hover:bg-accent hover:text-white
                        text-cream/60 transition"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteOffer(offer.id)}
                      className="p-2.5 rounded-xl bg-cream/10 hover:bg-red-500 hover:text-white
                        text-red-400 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ══════════ MODAL OFFRE ══════════ */}
      {offerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            onClick={() => setOfferModal(false)}
          />
          <div className="relative bg-cream border border-cream-dark rounded-3xl w-full max-w-lg
            shadow-2xl z-10 flex flex-col max-h-[90vh]">

            <div className="flex items-center justify-between px-6 py-5 border-b border-cream-dark">
              <h2 className="font-display text-lg font-bold text-ink">
                {editingOffer ? "Modifier l'offre" : "Nouvelle offre"}
              </h2>
              <button
                onClick={() => setOfferModal(false)}
                className="p-2 rounded-xl text-ink/40 hover:bg-peach transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                  Titre *
                </label>
                <input
                  value={offerForm.title}
                  onChange={(e) => setOfferForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Ex : Développeur Full Stack"
                  className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm focus:outline-none
                    focus:ring-2 focus:ring-accent/30"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                    Département
                  </label>
                  <input
                    value={offerForm.department}
                    onChange={(e) => setOfferForm((f) => ({ ...f, department: e.target.value }))}
                    placeholder="Tech, Design…"
                    className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm focus:outline-none
                      focus:ring-2 focus:ring-accent/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                    Localisation
                  </label>
                  <input
                    value={offerForm.location}
                    onChange={(e) => setOfferForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="Tunis, Remote…"
                    className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm focus:outline-none
                      focus:ring-2 focus:ring-accent/30"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                  Type de contrat
                </label>
                <select
                  value={offerForm.type}
                  onChange={(e) => setOfferForm((f) => ({ ...f, type: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm focus:outline-none
                    focus:ring-2 focus:ring-accent/30 appearance-none"
                >
                  {TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={offerForm.description}
                  onChange={(e) => setOfferForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Décrivez le poste…"
                  className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm resize-none
                    focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                  Prérequis
                </label>
                <textarea
                  rows={2}
                  value={offerForm.requirements}
                  onChange={(e) => setOfferForm((f) => ({ ...f, requirements: e.target.value }))}
                  placeholder="Compétences, expérience requise…"
                  className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm resize-none
                    focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </div>
              <label className="flex items-center gap-3 cursor-pointer p-3 bg-peach rounded-xl">
                <div
                  onClick={() => setOfferForm((f) => ({ ...f, active: !f.active }))}
                  className={`w-10 h-6 rounded-full flex items-center px-1 transition-all cursor-pointer
                    ${offerForm.active ? "bg-accent" : "bg-ink/20"}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform
                    ${offerForm.active ? "translate-x-4" : "translate-x-0"}`}
                  />
                </div>
                <span className="text-sm font-medium text-ink">
                  {offerForm.active ? "Offre visible" : "Offre masquée"}
                </span>
              </label>
            </div>

            <div className="px-6 py-4 border-t border-cream-dark flex gap-3">
              <button
                onClick={() => setOfferModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-peach text-ink/60 font-semibold text-sm
                  hover:bg-ink/10 transition"
              >
                Annuler
              </button>
              <button
                onClick={saveOffer}
                className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent-light text-white
                  font-semibold text-sm transition"
              >
                {editingOffer ? "Sauvegarder" : "Créer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────
// Vue détail d'une candidature
// ─────────────────────────────────────────────────────
function ApplicationDetail({ app, onBack, onStatusChange, onDelete, onDownload }) {
  const [notes, setNotes]             = useState(app.admin_notes || "");
  const [savingNotes, setSavingNotes] = useState(false);
  const cfg = STATUS_CONFIG[app.status] || STATUS_CONFIG.pending;

  const saveNotes = async (newStatus) => {
    setSavingNotes(true);
    await onStatusChange(app.id, newStatus || app.status, notes);
    setSavingNotes(false);
  };

  return (
    <div className="min-h-screen bg-cream p-8">

      {/* Retour */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-ink/50 hover:text-accent transition group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Toutes les candidatures
        </button>
      </div>

      <div className="max-w-3xl">

        {/* En-tête candidat */}
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-ink">{app.full_name}</h1>
            <p className="text-ink/50 mt-1">{app.position_desired}</p>
            <div className="flex items-center gap-2 mt-3">
              <span className={`text-xs px-3 py-1 rounded-full font-medium ${cfg.color}`}>
                {cfg.label}
              </span>
              <span className="text-xs text-ink/40">
                Reçue le {new Date(app.created_at).toLocaleDateString("fr-FR", {
                  day: "numeric", month: "long", year: "numeric",
                })}
              </span>
            </div>
          </div>

          {/* Actions statut */}
          <div className="flex gap-2 flex-wrap">
            {app.status !== "reviewed" && (
              <button
                onClick={() => saveNotes("reviewed")}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-100 text-blue-700
                  hover:bg-blue-200 transition text-sm font-medium"
              >
                <Eye className="w-4 h-4" /> Marquer en cours
              </button>
            )}
            {app.status !== "accepted" && (
              <button
                onClick={() => saveNotes("accepted")}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-100 text-green-700
                  hover:bg-green-200 transition text-sm font-medium"
              >
                <Check className="w-4 h-4" /> Accepter
              </button>
            )}
            {app.status !== "refused" && (
              <button
                onClick={() => saveNotes("refused")}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-100 text-red-700
                  hover:bg-red-200 transition text-sm font-medium"
              >
                <X className="w-4 h-4" /> Refuser
              </button>
            )}
            <button
              onClick={() => onDelete(app.id)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-ink/5 text-ink/50
                hover:bg-red-100 hover:text-red-600 transition text-sm font-medium"
            >
              <Trash2 className="w-4 h-4" /> Supprimer
            </button>
          </div>
        </div>

        {/* Infos personnelles */}
        <div className="bg-peach rounded-2xl p-6 mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoRow icon={<Mail className="w-4 h-4" />}     label="Email"      value={app.email} />
          <InfoRow icon={<Phone className="w-4 h-4" />}    label="Téléphone"  value={app.phone} />
          <InfoRow icon={<MapPin className="w-4 h-4" />}   label="Ville"      value={app.city} />
          <InfoRow
            icon={<Calendar className="w-4 h-4" />}
            label="Naissance"
            value={app.birth_date ? new Date(app.birth_date).toLocaleDateString("fr-FR") : null}
          />
          <InfoRow
            icon={<Clock className="w-4 h-4" />}
            label="Expérience"
            value={app.experience_years ? `${app.experience_years} an(s)` : null}
          />
          <InfoRow
            icon={<Calendar className="w-4 h-4" />}
            label="Disponible"
            value={app.availability_date ? new Date(app.availability_date).toLocaleDateString("fr-FR") : null}
          />
          {app.linkedin_url && (
            <a
              href={app.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-accent hover:underline"
            >
              <Linkedin className="w-4 h-4" /> LinkedIn
            </a>
          )}
          {app.portfolio_url && (
            <a
              href={app.portfolio_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-accent hover:underline"
            >
              <Globe className="w-4 h-4" /> Portfolio
            </a>
          )}
        </div>

        {/* Message */}
        {app.message && (
          <div className="bg-peach rounded-2xl p-6 mb-4">
            <p className="text-xs font-bold uppercase tracking-wide text-ink/40 mb-2">Message</p>
            <p className="text-sm text-ink/70 leading-relaxed whitespace-pre-wrap">{app.message}</p>
          </div>
        )}

        {/* ── Documents — boutons téléchargement ── */}
        <div className="bg-peach rounded-2xl p-6 mb-4">
          <p className="text-xs font-bold uppercase tracking-wide text-ink/40 mb-4">Documents</p>
          <div className="flex flex-wrap gap-3">

            {/* CV — passe le nom original pour nommer le fichier téléchargé */}
            <button
              onClick={() => onDownload("cv", app.id, app.cv_original_name)}
              className="flex items-center gap-2 px-4 py-2.5 bg-ink text-cream rounded-xl
                hover:bg-accent transition text-sm font-medium"
            >
              <Download className="w-4 h-4" />
              Télécharger CV
              <span className="text-cream/50 text-xs">({app.cv_original_name})</span>
            </button>

            {/* Lettre de motivation */}
            {app.cover_letter_filename && (
              <button
                onClick={() => onDownload("cover_letter", app.id, app.cover_letter_original_name)}
                className="flex items-center gap-2 px-4 py-2.5 bg-peach border border-ink/10
                  text-ink rounded-xl hover:bg-ink/10 transition text-sm font-medium"
              >
                <FileText className="w-4 h-4" />
                Lettre de motivation
                <span className="text-ink/40 text-xs">({app.cover_letter_original_name})</span>
              </button>
            )}
          </div>
        </div>

        {/* Notes admin */}
        <div className="bg-peach rounded-2xl p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-ink/40 mb-3">
            Notes internes (non visibles par le candidat)
          </p>
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Vos notes sur ce candidat…"
            className="w-full px-4 py-3 bg-cream rounded-xl text-sm resize-none focus:outline-none
              focus:ring-2 focus:ring-accent/30 border border-ink/5"
          />
          <button
            onClick={() => saveNotes()}
            disabled={savingNotes}
            className="mt-3 px-5 py-2.5 bg-accent text-white rounded-xl text-sm font-semibold
              hover:bg-accent-light transition disabled:opacity-50"
          >
            {savingNotes ? "Sauvegarde…" : "Sauvegarder les notes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────
// Composant utilitaire
// ─────────────────────────────────────────────────────
function InfoRow({ icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-ink/30">{icon}</span>
      <span className="text-ink/50">{label} :</span>
      <span className="text-ink font-medium">{value}</span>
    </div>
  );
}