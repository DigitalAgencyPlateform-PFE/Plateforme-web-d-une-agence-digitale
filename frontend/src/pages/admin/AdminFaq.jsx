// =====================================================
// Nova Digital — pages/admin/AdminFaq.jsx
// Gestion complète des FAQs : CRUD + catégories + ordre
// =====================================================

import { useEffect, useState } from "react";
import {
  Plus, Trash2, Edit, X, ChevronUp, ChevronDown,
  MessageCircle, Search, Filter, Eye, EyeOff,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../utils/api.js";

const EMPTY = {
  question_fr: "", question_en: "",
  answer_fr: "",   answer_en: "",
  category: "",    position: 0,
  active: true,
};

const CATEGORIES_SUGGESTIONS = [
  "Général", "Devis & Tarifs", "Délais", "Services", "Technique", "Support",
];

export default function AdminFaq() {
  const [faqs, setFaqs]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing]     = useState(null);
  const [form, setForm]           = useState(EMPTY);
  const [saving, setSaving]       = useState(false);
  const [search, setSearch]       = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [activeTab, setActiveTab] = useState("fr"); // "fr" | "en"

  const load = () => {
    setLoading(true);
    api.get("/faqs/admin/all")
      .then((r) => setFaqs(r.data))
      .catch(() => toast.error("Erreur de chargement"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  // Catégories uniques
  const categories = [...new Set(faqs.map((f) => f.category).filter(Boolean))];

  // FAQs filtrées
  const filtered = faqs.filter((f) => {
    const matchSearch =
      !search ||
      f.question_fr?.toLowerCase().includes(search.toLowerCase()) ||
      f.question_en?.toLowerCase().includes(search.toLowerCase());
    const matchCat = !filterCat || f.category === filterCat;
    return matchSearch && matchCat;
  });

  // Ouvrir modal ajout
  const openAdd = () => {
    setForm({ ...EMPTY, position: faqs.length });
    setEditing(null);
    setActiveTab("fr");
    setIsModalOpen(true);
  };

  // Ouvrir modal édition
  const openEdit = (faq) => {
    setForm({ ...EMPTY, ...faq });
    setEditing(faq.id);
    setActiveTab("fr");
    setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setForm(EMPTY); setEditing(null); };

  const f = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));

  // Sauvegarder
  const save = async (e) => {
    e.preventDefault();
    if (!form.question_fr.trim() || !form.answer_fr.trim()) {
      toast.error("Question et réponse FR sont obligatoires");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/faqs/${editing}`, form);
        toast.success("FAQ mise à jour");
      } else {
        await api.post("/faqs", form);
        toast.success("FAQ ajoutée");
      }
      closeModal();
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Erreur");
    } finally {
      setSaving(false);
    }
  };

  // Supprimer
  const remove = async (id) => {
    if (!confirm("Supprimer cette FAQ ?")) return;
    try {
      await api.delete(`/faqs/${id}`);
      toast.success("FAQ supprimée");
      load();
    } catch {
      toast.error("Erreur suppression");
    }
  };

  // Toggle actif/inactif
  const toggleActive = async (faq) => {
    try {
      await api.put(`/faqs/${faq.id}`, { ...faq, active: !faq.active });
      load();
    } catch {
      toast.error("Erreur");
    }
  };

  // Réordonner (monter / descendre)
  const moveItem = async (index, direction) => {
    const newFaqs = [...faqs];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newFaqs.length) return;

    [newFaqs[index], newFaqs[targetIndex]] = [newFaqs[targetIndex], newFaqs[index]];

    // Mettre à jour les positions localement
    setFaqs(newFaqs);

    // Envoyer le nouvel ordre au backend
    try {
      await api.put("/faqs/reorder", {
        order: newFaqs.map((f, i) => ({ id: f.id, position: i })),
      });
    } catch {
      toast.error("Erreur lors du réordonnancement");
      load(); // Recharger si erreur
    }
  };

  return (
    <div className="min-h-screen bg-cream p-8">

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink">FAQ</h1>
          <p className="text-ink/50 mt-1 text-sm">
            {faqs.length} question{faqs.length > 1 ? "s" : ""} —{" "}
            {faqs.filter((f) => f.active).length} active{faqs.filter((f) => f.active).length > 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 px-5 py-3 bg-accent hover:bg-accent-light
            text-white font-semibold rounded-2xl shadow-lg shadow-accent/30
            transition-all hover:shadow-xl hover:-translate-y-0.5"
        >
          <Plus className="w-4 h-4" />
          Nouvelle question
        </button>
      </div>

      {/* ── FILTRES ── */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/30" />
          <input
            type="text"
            placeholder="Rechercher…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-peach rounded-xl text-sm
              focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </div>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="px-4 py-2.5 bg-peach rounded-xl text-sm focus:outline-none
            focus:ring-2 focus:ring-accent/30 appearance-none min-w-[160px]"
        >
          <option value="">Toutes catégories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* ── LISTE ── */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map((i) => <div key={i} className="bg-peach rounded-2xl p-5 animate-pulse h-16" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <MessageCircle className="w-12 h-12 mx-auto mb-4 text-ink/20" />
          <p className="text-ink/40 mb-4">Aucune FAQ trouvée</p>
          <button onClick={openAdd} className="btn-primary">Créer une FAQ</button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((faq, index) => (
            <div
              key={faq.id}
              className={`group rounded-2xl px-5 py-4 flex items-center justify-between
                gap-4 transition-all duration-200 hover:shadow-md border
                ${faq.active
                  ? "bg-peach hover:bg-ink border-transparent hover:border-accent/20"
                  : "bg-cream-dark border-ink/5 opacity-60"
                }`}
            >
              {/* Boutons réordonnancement */}
              <div className="flex flex-col gap-0.5 flex-shrink-0">
                <button
                  onClick={() => moveItem(faqs.indexOf(faq), "up")}
                  disabled={faqs.indexOf(faq) === 0}
                  className="p-1 rounded hover:bg-ink/10 disabled:opacity-20 transition"
                >
                  <ChevronUp className="w-3 h-3 text-ink/50 group-hover:text-cream/50" />
                </button>
                <button
                  onClick={() => moveItem(faqs.indexOf(faq), "down")}
                  disabled={faqs.indexOf(faq) === faqs.length - 1}
                  className="p-1 rounded hover:bg-ink/10 disabled:opacity-20 transition"
                >
                  <ChevronDown className="w-3 h-3 text-ink/50 group-hover:text-cream/50" />
                </button>
              </div>

              {/* Contenu */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-ink group-hover:text-cream truncate transition-colors">
                  {faq.question_fr}
                </p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {faq.category && (
                    <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full font-medium">
                      {faq.category}
                    </span>
                  )}
                  <span className="text-xs text-ink/40 group-hover:text-cream/40 truncate transition-colors">
                    {faq.answer_fr?.substring(0, 80)}…
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 items-center flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                {/* Toggle actif */}
                <button
                  onClick={() => toggleActive(faq)}
                  className={`p-2.5 rounded-xl transition-all
                    ${faq.active
                      ? "text-green-400 hover:bg-green-500 hover:text-white"
                      : "text-ink/30 hover:bg-ink/10 hover:text-ink"
                    }`}
                  title={faq.active ? "Désactiver" : "Activer"}
                >
                  {faq.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => openEdit(faq)}
                  className="p-2.5 rounded-xl hover:bg-accent hover:text-white text-accent transition-all"
                  title="Modifier"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => remove(faq.id)}
                  className="p-2.5 rounded-xl hover:bg-red-500 hover:text-white text-red-400 transition-all"
                  title="Supprimer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ══════════ MODAL ══════════ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative bg-cream border border-cream-dark rounded-3xl w-full max-w-2xl
            shadow-2xl z-10 flex flex-col max-h-[92vh]">

            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-cream-dark">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center shadow-md shadow-accent/30">
                  {editing ? <Edit className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4 text-white" />}
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    {editing ? "Modifier la FAQ" : "Nouvelle FAQ"}
                  </h2>
                  <p className="text-xs text-ink/40">
                    {editing ? "Mettre à jour" : "Remplir les champs ci-dessous"}
                  </p>
                </div>
              </div>
              <button onClick={closeModal} className="p-2 rounded-xl text-ink/40 hover:bg-peach transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs langue */}
            <div className="flex gap-1 px-6 pt-4">
              {["fr", "en"].map((lang) => (
                <button
                  key={lang}
                  onClick={() => setActiveTab(lang)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all
                    ${activeTab === lang ? "bg-ink text-cream" : "text-ink/50 hover:bg-peach"}`}
                >
                  🇫🇷 {lang === "fr" ? "Français" : "🇬🇧 English"}
                </button>
              ))}
            </div>

            {/* Modal Body */}
            <form onSubmit={save} id="faq-form" className="overflow-y-auto px-6 py-5 space-y-4 flex-1">

              {/* Catégorie + Position */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                    Catégorie
                  </label>
                  <input
                    list="cat-suggestions"
                    placeholder="Ex: Tarifs, Services…"
                    value={form.category}
                    onChange={f("category")}
                    className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm focus:outline-none
                      focus:ring-2 focus:ring-accent/30"
                  />
                  <datalist id="cat-suggestions">
                    {CATEGORIES_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                    Position
                  </label>
                  <input
                    type="number" min="0"
                    value={form.position}
                    onChange={f("position")}
                    className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm focus:outline-none
                      focus:ring-2 focus:ring-accent/30"
                  />
                </div>
              </div>

              {/* Question */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                  Question {activeTab === "fr" ? "(FR) *" : "(EN)"}
                </label>
                <input
                  placeholder={activeTab === "fr"
                    ? "Ex : Comment demander un devis ?"
                    : "Ex : How to request a quote?"}
                  value={activeTab === "fr" ? form.question_fr : form.question_en}
                  onChange={f(activeTab === "fr" ? "question_fr" : "question_en")}
                  required={activeTab === "fr"}
                  className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm focus:outline-none
                    focus:ring-2 focus:ring-accent/30"
                />
              </div>

              {/* Réponse */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-ink/50 mb-1.5">
                  Réponse {activeTab === "fr" ? "(FR) *" : "(EN)"}
                </label>
                <textarea
                  rows={5}
                  placeholder={activeTab === "fr"
                    ? "Répondez clairement et de façon détaillée…"
                    : "Answer clearly and in detail…"}
                  value={activeTab === "fr" ? form.answer_fr : form.answer_en}
                  onChange={f(activeTab === "fr" ? "answer_fr" : "answer_en")}
                  required={activeTab === "fr"}
                  className="w-full px-4 py-2.5 bg-peach rounded-xl text-sm resize-none
                    focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </div>

              {/* Toggle actif */}
              <label className="flex items-center gap-3 cursor-pointer p-3 bg-peach rounded-xl">
                <div
                  onClick={() => setForm((prev) => ({ ...prev, active: !prev.active }))}
                  className={`w-10 h-6 rounded-full flex items-center px-1 transition-all cursor-pointer
                    ${form.active ? "bg-accent" : "bg-ink/20"}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform
                    ${form.active ? "translate-x-4" : "translate-x-0"}`} />
                </div>
                <span className="text-sm font-medium text-ink">
                  {form.active ? "Visible pour les visiteurs" : "Masquée aux visiteurs"}
                </span>
              </label>
            </form>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-cream-dark flex gap-3">
              <button
                type="button" onClick={closeModal}
                className="flex-1 py-2.5 rounded-xl bg-peach text-ink/60 font-semibold text-sm
                  hover:bg-ink/10 transition"
              >
                Annuler
              </button>
              <button
                type="submit" form="faq-form" disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent-light text-white
                  font-semibold text-sm shadow-lg shadow-accent/30 transition disabled:opacity-60"
              >
                {saving ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Chargement…
                  </span>
                ) : editing ? "Sauvegarder" : "Ajouter"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}