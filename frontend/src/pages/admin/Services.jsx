import { useEffect, useState, useCallback } from "react";
import {
  Plus, Trash2, Edit, X, ChevronDown,
  Code, Globe, Paintbrush, Smartphone, Megaphone,
  Database, Cloud, Shield, Rocket, Layout,
  ListChecks, ChevronRight, ChevronLeft, GripVertical,
  ToggleLeft, ToggleRight, HelpCircle, AlignLeft, CheckSquare,
  Type, List,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../utils/api.js";

/* ── ICONS ── */
const ICONS = [
  { name: "Code",        icon: Code },
  { name: "Globe",       icon: Globe },
  { name: "Paintbrush", icon: Paintbrush },
  { name: "Smartphone", icon: Smartphone },
  { name: "Megaphone",  icon: Megaphone },
  { name: "Database",   icon: Database },
  { name: "Cloud",      icon: Cloud },
  { name: "Shield",     icon: Shield },
  { name: "Rocket",     icon: Rocket },
  { name: "Layout",     icon: Layout },
];

const FIELD_TYPES = [
  { value: "text",     label: "Texte court",         icon: Type },
  { value: "textarea", label: "Texte long",           icon: AlignLeft },
  { value: "radio",    label: "Choix unique",         icon: HelpCircle },
  { value: "checkbox", label: "Choix multiple",       icon: CheckSquare },
  { value: "select",   label: "Liste déroulante",     icon: List },
];

const FIELD_TYPE_COLORS = {
  text:     "bg-blue-50 text-blue-600",
  textarea: "bg-purple-50 text-purple-600",
  radio:    "bg-emerald-50 text-emerald-600",
  checkbox: "bg-orange-50 text-orange-600",
  select:   "bg-pink-50 text-pink-600",
};

const emptyService = {
  slug: "", title_fr: "", title_en: "",
  excerpt_fr: "", excerpt_en: "",
  description_fr: "", description_en: "",
  icon: "Code", image_url: "", base_price: 0, active: true,
};

const emptyQuestion = {
  label_fr: "", label_en: "",
  field_type: "text",
  options_fr: "",   // texte brut, une option par ligne
  options_en: "",
  required: false,
  active: true,
  order: 0,
};

const getIcon = (name, size = 22) => {
  const item = ICONS.find((i) => i.name === name);
  if (!item) return null;
  const Icon = item.icon;
  return <Icon size={size} />;
};

// ─── Sous-composant : Gestionnaire de questions ───────────────────────────────
function QuestionsManager({ service, onClose }) {
  const [questions, setQuestions] = useState([]);
  const [editingQ, setEditingQ]   = useState(null);  // id ou null
  const [formQ, setFormQ]         = useState(emptyQuestion);
  const [isQModalOpen, setQModal] = useState(false);
  const [loadingQ, setLoadingQ]   = useState(false);

  const loadQuestions = useCallback(() => {
    api.get(`/services/${service.id}/questions`)
      .then((r) => setQuestions(r.data))
      .catch(() => toast.error("Erreur chargement questions"));
  }, [service.id]);

  useEffect(() => { loadQuestions(); }, [loadQuestions]);

  const openAddQ  = () => { setFormQ({ ...emptyQuestion, order: questions.length }); setEditingQ(null); setQModal(true); };
  const openEditQ = (q) => {
    setFormQ({
      ...q,
      options_fr: tryParseOptions(q.options_fr),
      options_en: tryParseOptions(q.options_en),
    });
    setEditingQ(q.id);
    setQModal(true);
  };
  const closeQModal = () => { setQModal(false); setFormQ(emptyQuestion); setEditingQ(null); };

  // Convertit le JSON stocké en BDD → texte brut (une option par ligne) pour l'éditeur
  const tryParseOptions = (raw) => {
    if (!raw) return "";
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Supporte ["label"] ou [{"value":"x","label":"y"}]
        return parsed.map((o) => (typeof o === "object" ? `${o.value}|${o.label}` : o)).join("\n");
      }
    } catch {}
    return raw;
  };

  // Convertit le texte brut (une option par ligne) → tableau pour la BDD
  const parseOptionsToArray = (text) => {
    if (!text || !text.trim()) return null;
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    return lines.map((line) => {
      if (line.includes("|")) {
        const [value, ...rest] = line.split("|");
        return { value: value.trim(), label: rest.join("|").trim() };
      }
      return line;
    });
  };

  const saveQuestion = async () => {
    if (!formQ.label_fr || !formQ.label_en) {
      toast.error("Les libellés FR et EN sont obligatoires.");
      return;
    }
    setLoadingQ(true);
    const needsOptions = ["radio", "checkbox", "select"].includes(formQ.field_type);
    const payload = {
      label_fr: formQ.label_fr,
      label_en: formQ.label_en,
      field_type: formQ.field_type,
      options_fr: needsOptions ? parseOptionsToArray(formQ.options_fr) : null,
      options_en: needsOptions ? parseOptionsToArray(formQ.options_en) : null,
      required: formQ.required,
      active: formQ.active,
      order: Number(formQ.order) || 0,
    };

    try {
      if (editingQ) {
        await api.put(`/services/${service.id}/questions/${editingQ}`, payload);
        toast.success("Question mise à jour");
      } else {
        await api.post(`/services/${service.id}/questions`, payload);
        toast.success("Question ajoutée");
      }
      closeQModal(); loadQuestions();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Erreur");
    } finally { setLoadingQ(false); }
  };

  const deleteQuestion = async (qid) => {
    if (!confirm("Supprimer cette question ?")) return;
    try {
      await api.delete(`/services/${service.id}/questions/${qid}`);
      toast.success("Question supprimée"); loadQuestions();
    } catch { toast.error("Erreur suppression"); }
  };

  const toggleActive = async (q) => {
    try {
      await api.put(`/services/${service.id}/questions/${q.id}`, { active: !q.active });
      loadQuestions();
    } catch { toast.error("Erreur"); }
  };

  const needsOptions = ["radio", "checkbox", "select"].includes(formQ.field_type);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-cream border border-cream-dark rounded-3xl w-full max-w-2xl shadow-2xl z-10 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-cream-dark">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center shadow-md shadow-accent/30">
              <ListChecks size={16} className="text-white" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Questions du service</h2>
              <p className="text-xs text-olive">{service.title_fr} · {questions.length} question{questions.length > 1 ? "s" : ""}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={openAddQ}
              className="flex items-center gap-1.5 px-4 py-2 bg-accent hover:bg-accent-light text-white text-xs font-semibold rounded-xl shadow-sm shadow-accent/30 transition-all"
            >
              <Plus size={13} /> Ajouter
            </button>
            <button onClick={onClose} className="p-2 rounded-xl text-olive hover:bg-cream-dark hover:text-ink transition-all">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          {questions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-14 h-14 bg-cream-dark rounded-2xl flex items-center justify-center mb-3">
                <HelpCircle size={24} className="text-accent" />
              </div>
              <h3 className="font-display font-bold text-ink mb-1">Aucune question</h3>
              <p className="text-sm text-olive mb-5">Ajoutez des questions pour guider vos clients lors de la demande de devis</p>
              <button onClick={openAddQ} className="px-5 py-2.5 bg-accent text-white rounded-xl hover:bg-accent-light transition-all font-semibold text-sm">
                Ajouter une question
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {questions.map((q, idx) => {
                const FTIcon = FIELD_TYPES.find((t) => t.value === q.field_type)?.icon || Type;
                const ftLabel = FIELD_TYPES.find((t) => t.value === q.field_type)?.label || q.field_type;
                const ftColor = FIELD_TYPE_COLORS[q.field_type] || "bg-gray-50 text-gray-500";

                let optionsPreview = "";
                if (q.options_fr) {
                  try {
                    const parsed = JSON.parse(q.options_fr);
                    if (Array.isArray(parsed)) {
                      optionsPreview = parsed
                        .slice(0, 3)
                        .map((o) => (typeof o === "object" ? o.label : o))
                        .join(", ");
                      if (parsed.length > 3) optionsPreview += `… +${parsed.length - 3}`;
                    }
                  } catch {}
                }

                return (
                  <div
                    key={q.id}
                    className={`group flex items-start gap-3 px-4 py-3.5 rounded-2xl border transition-all duration-200
                      ${q.active
                        ? "bg-cream-dark hover:bg-peach border-transparent hover:border-accent/20"
                        : "bg-cream-dark/50 border-dashed border-ink/10 opacity-60"
                      }`}
                  >
                    {/* Numéro + drag handle */}
                    <div className="flex items-center gap-1.5 pt-0.5 shrink-0">
                      <GripVertical size={14} className="text-olive/40" />
                      <span className="text-xs font-bold text-olive/60 w-4">{idx + 1}</span>
                    </div>

                    {/* Contenu */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{q.label_fr}</p>
                      {q.label_en && <p className="text-xs text-olive truncate mt-0.5">{q.label_en}</p>}
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${ftColor}`}>
                          <FTIcon size={11} />
                          {ftLabel}
                        </span>
                        {q.required && (
                          <span className="text-xs font-medium px-2 py-1 rounded-full bg-red-50 text-red-500">Obligatoire</span>
                        )}
                        {optionsPreview && (
                          <span className="text-xs text-olive/70 truncate max-w-[200px]">{optionsPreview}</span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        onClick={() => toggleActive(q)}
                        className="p-2 rounded-xl text-olive hover:bg-accent/10 hover:text-accent transition-all"
                        title={q.active ? "Désactiver" : "Activer"}
                      >
                        {q.active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                      </button>
                      <button
                        onClick={() => openEditQ(q)}
                        className="p-2 bg-cream hover:bg-accent hover:text-white text-accent rounded-xl transition-all"
                        title="Modifier"
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => deleteQuestion(q.id)}
                        className="p-2 bg-cream hover:bg-red-500 hover:text-white text-red-400 rounded-xl transition-all"
                        title="Supprimer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Modal Question ── */}
      {isQModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={closeQModal} />
          <div className="relative bg-cream border border-cream-dark rounded-3xl w-full max-w-lg shadow-2xl z-10 flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-cream-dark">
              <h3 className="font-display text-base font-bold text-ink">
                {editingQ ? "Modifier la question" : "Nouvelle question"}
              </h3>
              <button onClick={closeQModal} className="p-1.5 rounded-lg text-olive hover:bg-cream-dark transition-all">
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">
              {/* Type de champ */}
              <div>
                <label className="block text-xs font-bold text-ink-soft mb-2 uppercase tracking-wide">Type de champ</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {FIELD_TYPES.map((ft) => {
                    const FTIcon = ft.icon;
                    const selected = formQ.field_type === ft.value;
                    return (
                      <button
                        key={ft.value}
                        type="button"
                        onClick={() => setFormQ({ ...formQ, field_type: ft.value })}
                        className={`flex flex-col items-center gap-1 p-2.5 rounded-xl text-xs font-medium border-2 transition-all
                          ${selected ? "border-accent bg-accent/10 text-accent" : "border-transparent bg-cream-dark text-olive hover:border-accent/30"}`}
                      >
                        <FTIcon size={16} />
                        <span className="text-[10px] leading-tight text-center">{ft.label.split(" ")[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Libellé FR */}
              <div>
                <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Question (FR) *</label>
                <input
                  value={formQ.label_fr}
                  onChange={(e) => setFormQ({ ...formQ, label_fr: e.target.value })}
                  placeholder="Ex : Quel type de site souhaitez-vous ?"
                  className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm"
                />
              </div>

              {/* Libellé EN */}
              <div>
                <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Question (EN) *</label>
                <input
                  value={formQ.label_en}
                  onChange={(e) => setFormQ({ ...formQ, label_en: e.target.value })}
                  placeholder="Ex : What type of website do you need?"
                  className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm"
                />
              </div>

              {/* Options (si radio/checkbox/select) */}
              {needsOptions && (
                <div className="space-y-3">
                  <div className="p-3 bg-accent/5 border border-accent/20 rounded-xl">
                    <p className="text-xs text-accent font-medium">
                      💡 Une option par ligne. Format simple : <code className="bg-accent/10 px-1 rounded">Valeur</code> ou avec valeur distincte : <code className="bg-accent/10 px-1 rounded">valeur|Label affiché</code>
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Options (FR)</label>
                    <textarea
                      rows={4}
                      value={formQ.options_fr}
                      onChange={(e) => setFormQ({ ...formQ, options_fr: e.target.value })}
                      placeholder={"vitrine|Site vitrine\necommerce|E-commerce\nportfolio|Portfolio"}
                      className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/40 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-xs font-mono resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Options (EN)</label>
                    <textarea
                      rows={4}
                      value={formQ.options_en}
                      onChange={(e) => setFormQ({ ...formQ, options_en: e.target.value })}
                      placeholder={"vitrine|Showcase site\necommerce|E-commerce\nportfolio|Portfolio"}
                      className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/40 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-xs font-mono resize-none"
                    />
                  </div>
                </div>
              )}

              {/* Ordre + obligatoire */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Ordre d'affichage</label>
                  <input
                    type="number"
                    min="0"
                    value={formQ.order}
                    onChange={(e) => setFormQ({ ...formQ, order: e.target.value })}
                    className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 text-sm"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <label
                    onClick={() => setFormQ({ ...formQ, required: !formQ.required })}
                    className="flex items-center gap-3 cursor-pointer p-3 bg-cream-dark rounded-xl border border-cream-dark h-[42px]"
                  >
                    <div className={`w-9 h-5 rounded-full transition-all flex items-center px-0.5 cursor-pointer ${formQ.required ? "bg-accent" : "bg-sage"}`}>
                      <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform ${formQ.required ? "translate-x-4" : "translate-x-0"}`} />
                    </div>
                    <span className="text-xs font-semibold text-ink-soft">Obligatoire</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-cream-dark flex gap-3">
              <button onClick={closeQModal} className="flex-1 py-2.5 rounded-xl bg-cream-dark hover:bg-peach text-ink-soft font-semibold border border-cream-dark transition-all text-sm">
                Annuler
              </button>
              <button onClick={saveQuestion} disabled={loadingQ} className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent-light text-white font-semibold shadow-lg shadow-accent/30 transition-all text-sm disabled:opacity-60">
                {loadingQ ? "Enregistrement…" : editingQ ? "Sauvegarder" : "Ajouter"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function AdminServices() {
  const [items, setItems]                   = useState([]);
  const [editing, setEditing]               = useState(null);
  const [form, setForm]                     = useState(emptyService);
  const [isModalOpen, setIsModalOpen]       = useState(false);
  const [isLoading, setIsLoading]           = useState(false);
  const [managingService, setManagingService] = useState(null); // service dont on gère les questions

  const load = () =>
    api.get("/services/admin/all")
      .then((r) => setItems(r.data))
      .catch(() => toast.error("Erreur de chargement"));

  useEffect(() => { load(); }, []);

  const openAdd   = () => { setForm(emptyService); setEditing(null); setIsModalOpen(true); };
  const openEdit  = (s) => { setForm({ ...emptyService, ...s }); setEditing(s.id); setIsModalOpen(true); };
  const closeModal = () => { setIsModalOpen(false); setForm(emptyService); setEditing(null); };

  const save = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (editing) {
        await api.put(`/services/${editing}`, form);
        toast.success("Service mis à jour");
      } else {
        await api.post("/services", form);
        toast.success("Service ajouté");
      }
      closeModal(); load();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Erreur");
    } finally { setIsLoading(false); }
  };

  const remove = async (id) => {
    if (!confirm("Supprimer ce service et toutes ses questions ?")) return;
    try {
      await api.delete(`/services/${id}`);
      toast.success("Service supprimé"); load();
    } catch { toast.error("Erreur suppression"); }
  };

  const f = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="min-h-screen bg-cream p-8">

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink tracking-tight">Services</h1>
          <p className="text-olive mt-1 text-sm">
            {items.length} service{items.length > 1 ? "s" : ""} enregistré{items.length > 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 px-5 py-3 bg-accent hover:bg-accent-light text-white font-semibold rounded-2xl shadow-lg shadow-accent/30 transition-all hover:shadow-xl hover:-translate-y-0.5"
        >
          <Plus size={18} />
          Nouveau service
        </button>
      </div>

      {/* ── LIST ── */}
      <div className="space-y-3">
        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-cream-dark rounded-2xl flex items-center justify-center mb-4">
              <Rocket size={28} className="text-accent" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink mb-1">Aucun service</h3>
            <p className="text-sm text-olive mb-6">Commencez par créer votre premier service</p>
            <button onClick={openAdd} className="px-5 py-2.5 bg-accent text-white rounded-xl hover:bg-accent-light transition-all font-semibold">
              Créer maintenant
            </button>
          </div>
        )}

        {items.map((s) => {
          const qCount = s.questions?.length || 0;
          return (
            <div
              key={s.id}
              className="group bg-cream-dark hover:bg-peach border border-transparent hover:border-accent/20 rounded-2xl px-5 py-4 flex justify-between items-center transition-all duration-200 hover:shadow-md"
            >
              {/* Left */}
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-peach group-hover:bg-accent/10 rounded-xl flex items-center justify-center text-accent transition-colors flex-shrink-0">
                  {getIcon(s.icon)}
                </div>
                <div>
                  <p className="font-display font-semibold text-ink text-base leading-tight">{s.title_fr}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-xs text-olive bg-cream px-2 py-0.5 rounded-full font-medium">{s.slug}</span>
                    <span className="text-xs text-olive">·</span>
                    <span className="text-xs font-bold text-accent">{s.base_price} DT</span>
                    <span className="text-xs text-olive">·</span>
                    {/* Badge questions */}
                    <span
                      className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full cursor-pointer transition-all
                        ${qCount > 0 ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" : "bg-orange-50 text-orange-500 hover:bg-orange-100"}`}
                      onClick={() => setManagingService(s)}
                      title="Gérer les questions"
                    >
                      <ListChecks size={11} />
                      {qCount > 0 ? `${qCount} question${qCount > 1 ? "s" : ""}` : "Aucune question"}
                    </span>
                    {!s.active && (
                      <>
                        <span className="text-xs text-olive">·</span>
                        <span className="text-xs text-olive/60 italic">Inactif</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {/* Bouton Questions */}
                <button
                  onClick={() => setManagingService(s)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-cream hover:bg-emerald-500 hover:text-white text-emerald-600 rounded-xl transition-all text-xs font-semibold"
                  title="Gérer les questions"
                >
                  <ListChecks size={14} />
                  Questions
                </button>
                <button
                  onClick={() => openEdit(s)}
                  className="p-2.5 bg-cream hover:bg-accent hover:text-white text-accent rounded-xl transition-all"
                  title="Modifier"
                >
                  <Edit size={15} />
                </button>
                <button
                  onClick={() => remove(s.id)}
                  className="p-2.5 bg-cream hover:bg-red-500 hover:text-white text-red-400 rounded-xl transition-all"
                  title="Supprimer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Modal Questions Manager ── */}
      {managingService && (
        <QuestionsManager
          service={managingService}
          onClose={() => { setManagingService(null); load(); }}
        />
      )}

      {/* ══════════ MODAL SERVICE ══════════ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={closeModal} />

          <div className="relative bg-cream border border-cream-dark rounded-3xl w-full max-w-xl shadow-2xl z-10 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-cream-dark">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center shadow-md shadow-accent/30">
                  {editing ? <Edit size={16} className="text-white" /> : <Plus size={16} className="text-white" />}
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    {editing ? "Modifier le service" : "Ajouter un service"}
                  </h2>
                  <p className="text-xs text-olive">
                    {editing ? "Mettre à jour les informations" : "Remplir les champs ci-dessous"}
                  </p>
                </div>
              </div>
              <button onClick={closeModal} className="p-2 rounded-xl text-olive hover:bg-cream-dark hover:text-ink transition-all">
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">

              {/* Slug + Prix */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Slug *</label>
                  <input required placeholder="ex: web-design" value={form.slug} onChange={f("slug")}
                    className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Prix (DT)</label>
                  <input type="number" min="0" placeholder="0" value={form.base_price} onChange={f("base_price")}
                    className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm" />
                </div>
              </div>

              {/* Titre FR + EN */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Titre FR</label>
                  <input placeholder="Développement Web" value={form.title_fr} onChange={f("title_fr")}
                    className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Title EN</label>
                  <input placeholder="Web Development" value={form.title_en} onChange={f("title_en")}
                    className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm" />
                </div>
              </div>

              {/* ── EXCERPT FR + EN (NOUVEAU) ── */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Extrait FR</label>
                  <textarea
                    rows={3}
                    placeholder="Courte description affichée dans les listes et cartes..."
                    value={form.excerpt_fr}
                    onChange={f("excerpt_fr")}
                    className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Excerpt EN</label>
                  <textarea
                    rows={3}
                    placeholder="Short description shown in lists and cards..."
                    value={form.excerpt_en}
                    onChange={f("excerpt_en")}
                    className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm resize-none"
                  />
                </div>
              </div>

              {/* Description FR + EN */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Description FR</label>
                  <textarea rows={4} placeholder="Description complète en français..." value={form.description_fr} onChange={f("description_fr")}
                    className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm resize-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Description EN</label>
                  <textarea rows={4} placeholder="Full description in English..." value={form.description_en} onChange={f("description_en")}
                    className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm resize-none" />
                </div>
              </div>

              {/* Image URL */}
              <div>
                <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Image URL</label>
                <input placeholder="https://..." value={form.image_url} onChange={f("image_url")}
                  className="w-full px-4 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm" />
                {form.image_url && (
                  <img src={form.image_url} alt="preview"
                    className="mt-2 h-28 w-full object-cover rounded-xl border border-cream-dark"
                    onError={(e) => (e.target.style.display = "none")} />
                )}
              </div>

              {/* Icône */}
              <div>
                <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">Icône</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-accent pointer-events-none flex items-center">
                    {getIcon(form.icon, 16)}
                  </div>
                  <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}
                    className="w-full pl-9 pr-9 py-2.5 bg-cream-dark border border-cream-dark rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all text-sm appearance-none cursor-pointer">
                    {ICONS.map((i) => <option key={i.name} value={i.name}>{i.name}</option>)}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-olive pointer-events-none">
                    <ChevronDown size={15} />
                  </div>
                </div>
              </div>

              {/* Toggle actif */}
              <label className="flex items-center gap-3 cursor-pointer p-3 bg-cream-dark rounded-xl border border-cream-dark">
                <div onClick={() => setForm({ ...form, active: !form.active })}
                  className={`w-10 h-6 rounded-full transition-all flex items-center px-1 cursor-pointer ${form.active ? "bg-accent" : "bg-sage"}`}>
                  <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform ${form.active ? "translate-x-4" : "translate-x-0"}`} />
                </div>
                <span className="text-sm font-semibold text-ink-soft">{form.active ? "Service actif" : "Service inactif"}</span>
              </label>

              {/* Hint questions */}
              {editing && (
                <div
                  onClick={() => { closeModal(); setManagingService(items.find((s) => s.id === editing)); }}
                  className="flex items-center gap-3 p-3 bg-accent/5 border border-accent/20 rounded-xl cursor-pointer hover:bg-accent/10 transition-all"
                >
                  <ListChecks size={16} className="text-accent shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-accent">Gérer les questions de ce service</p>
                    <p className="text-xs text-olive/70">Cliquez pour ajouter/modifier les questions du formulaire devis</p>
                  </div>
                  <ChevronRight size={14} className="text-accent" />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-cream-dark flex gap-3">
              <button type="button" onClick={closeModal}
                className="flex-1 py-2.5 rounded-xl bg-cream-dark hover:bg-peach text-ink-soft font-semibold border border-cream-dark transition-all text-sm">
                Annuler
              </button>
              <button onClick={save} disabled={isLoading}
                className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent-light text-white font-semibold shadow-lg shadow-accent/30 transition-all text-sm disabled:opacity-60">
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Chargement...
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