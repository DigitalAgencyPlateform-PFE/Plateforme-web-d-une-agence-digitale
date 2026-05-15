import { useEffect, useState } from "react";
import { Plus, Trash2, Edit, X, Image } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../utils/api.js";

const CATEGORIES = [
  "Web Design",
  "Développement Web",
  "Mobile",
  "Branding",
  "UI/UX",
  "E-commerce",
  "Marketing",
  "Autre",
];

const empty = {
  slug: "",
  title: "",
  client: "",
  category: "",
  cover_url: "",
  url: "",
  year: new Date().getFullYear(),
};

/* ── Field wrapper — EN DEHORS du composant principal ── */
const Field = ({ label, error, children, span }) => (
  <div className={span ? "md:col-span-2" : ""}>
    <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">{label}</label>
    {children}
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

export default function AdminPortfolio() {
  const [items, setItems]             = useState([]);
  const [editing, setEditing]         = useState(null);
  const [form, setForm]               = useState(empty);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading]     = useState(false);
  const [errors, setErrors]           = useState({});

  const load = () =>
    api.get("/portfolio")
      .then((r) => setItems(r.data))
      .catch(() => toast.error("Erreur de chargement"));

  useEffect(() => { load(); }, []);

  const openAdd  = () => { setForm(empty); setEditing(null); setErrors({}); setIsModalOpen(true); };
  const openEdit = (p) => { setForm({ ...empty, ...p }); setEditing(p.id); setErrors({}); setIsModalOpen(true); };
  const closeModal = () => { setIsModalOpen(false); setForm(empty); setEditing(null); setErrors({}); };

  const f = (k) => (e) => {
    setForm((prev) => ({ ...prev, [k]: e.target.value }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: "" }));
  };

  /* ── VALIDATION ── */
  const validate = () => {
    const e = {};
    if (!form.slug.trim()) e.slug = "Le slug est requis";
    else if (!/^[a-z0-9-]+$/.test(form.slug.trim())) e.slug = "Slug : minuscules, chiffres et tirets uniquement";
    if (!form.title.trim()) e.title = "Le titre est requis";
    if (!form.client.trim()) e.client = "Le client est requis";
    if (!form.category) e.category = "La catégorie est requise";
    const y = Number(form.year);
    if (!form.year || isNaN(y) || y < 2000 || y > new Date().getFullYear() + 1)
      e.year = `Année invalide (2000 – ${new Date().getFullYear() + 1})`;
    return e;
  };

  const inputClass = (key) =>
    `w-full px-4 py-2.5 bg-cream-dark border rounded-xl text-ink placeholder-olive/50 focus:outline-none focus:ring-2 transition-all text-sm ${
      errors[key]
        ? "border-red-400 focus:ring-red-200 focus:border-red-400"
        : "border-cream-dark focus:ring-accent/30 focus:border-accent"
    }`;

  const save = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setIsLoading(true);
    try {
      const payload = { ...form, year: Number(form.year) };
      if (editing) {
        await api.put(`/portfolio/${editing}`, payload);
        toast.success("Projet mis à jour");
      } else {
        await api.post("/portfolio", payload);
        toast.success("Projet ajouté");
      }
      closeModal(); load();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Erreur");
    } finally { setIsLoading(false); }
  };

  const remove = async (id) => {
    if (!confirm("Supprimer ce projet ?")) return;
    try {
      await api.delete(`/portfolio/${id}`);
      toast.success("Projet supprimé"); load();
    } catch { toast.error("Erreur suppression"); }
  };

  return (
    <div className="min-h-screen bg-cream p-8">

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink tracking-tight">Portfolio</h1>
          <p className="text-olive mt-1 text-sm">
            {items.length} projet{items.length > 1 ? "s" : ""} enregistré{items.length > 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 px-5 py-3 bg-accent hover:bg-accent-light text-white font-semibold rounded-2xl shadow-lg shadow-accent/30 transition-all hover:shadow-xl hover:-translate-y-0.5"
        >
          <Plus size={18} />
          Nouveau projet
        </button>
      </div>

      {/* ── LIST ── */}
      <div className="space-y-3">
        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-cream-dark rounded-2xl flex items-center justify-center mb-4">
              <Image size={28} className="text-accent" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink mb-1">Aucun projet</h3>
            <p className="text-sm text-olive mb-6">Commencez par ajouter votre premier projet</p>
            <button
              onClick={openAdd}
              className="px-5 py-2.5 bg-accent text-white rounded-xl hover:bg-accent-light transition-all font-semibold"
            >
              Créer maintenant
            </button>
          </div>
        )}

        {items.map((p) => (
          <div
            key={p.id}
            className="group bg-cream-dark hover:bg-peach border border-transparent hover:border-accent/20 rounded-2xl px-5 py-4 flex justify-between items-center transition-all duration-200 hover:shadow-md"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl flex-shrink-0 overflow-hidden bg-peach group-hover:bg-accent/10 flex items-center justify-center transition-colors">
                {p.cover_url ? (
                  <img
                    src={p.cover_url}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.style.display = "none"; }}
                  />
                ) : (
                  <Image size={20} className="text-accent" />
                )}
              </div>
              <div>
                <p className="font-display font-semibold text-ink text-base leading-tight">{p.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-olive bg-cream px-2 py-0.5 rounded-full font-medium">
                    {p.slug}
                  </span>
                  <span className="text-xs text-olive">·</span>
                  <span className="text-xs text-olive">{p.client}</span>
                  <span className="text-xs text-olive">·</span>
                  <span className="text-xs font-bold text-accent">{p.category}</span>
                  <span className="text-xs text-olive">·</span>
                  <span className="text-xs text-olive">{p.year}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              {p.url && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-cream hover:bg-accent hover:text-white text-accent rounded-xl transition-all"
                  title="Voir le projet"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                </a>
              )}
              <button
                onClick={() => openEdit(p)}
                className="p-2.5 bg-cream hover:bg-accent hover:text-white text-accent rounded-xl transition-all"
                title="Modifier"
              >
                <Edit size={15} />
              </button>
              <button
                onClick={() => remove(p.id)}
                className="p-2.5 bg-cream hover:bg-red-500 hover:text-white text-red-400 rounded-xl transition-all"
                title="Supprimer"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ══════════ MODAL ══════════ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={closeModal} />

          <div className="relative bg-cream border border-cream-dark rounded-3xl w-full max-w-xl shadow-2xl z-10 flex flex-col max-h-[90vh]">

            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-cream-dark">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center shadow-md shadow-accent/30">
                  {editing
                    ? <Edit size={16} className="text-white" />
                    : <Plus size={16} className="text-white" />
                  }
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">
                    {editing ? "Modifier le projet" : "Ajouter un projet"}
                  </h2>
                  <p className="text-xs text-olive">
                    {editing ? "Mettre à jour les informations" : "Remplir les champs ci-dessous"}
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-2 rounded-xl text-olive hover:bg-cream-dark hover:text-ink transition-all"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">

              <div className="grid grid-cols-2 gap-3">
                <Field label="Slug *" error={errors.slug}>
                  <input
                    placeholder="ex: projet-client"
                    value={form.slug}
                    onChange={f("slug")}
                    className={inputClass("slug")}
                  />
                </Field>
                <Field label="Année *" error={errors.year}>
                  <input
                    type="number"
                    placeholder={String(new Date().getFullYear())}
                    value={form.year}
                    onChange={f("year")}
                    min="2000"
                    max={new Date().getFullYear() + 1}
                    className={inputClass("year")}
                  />
                </Field>
              </div>

              <Field label="Titre *" error={errors.title}>
                <input
                  placeholder="Nom du projet"
                  value={form.title}
                  onChange={f("title")}
                  className={inputClass("title")}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Client *" error={errors.client}>
                  <input
                    placeholder="Nom du client"
                    value={form.client}
                    onChange={f("client")}
                    className={inputClass("client")}
                  />
                </Field>

                <Field label="Catégorie *" error={errors.category}>
                  <div className="relative">
                    <select
                      value={form.category}
                      onChange={f("category")}
                      className={`${inputClass("category")} appearance-none pr-9 cursor-pointer`}
                    >
                      <option value="">Sélectionner...</option>
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-olive pointer-events-none flex items-center">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="6 9 12 15 18 9"/>
                      </svg>
                    </div>
                  </div>
                </Field>
              </div>

              <Field label="URL du projet">
                <input
                  placeholder="https://..."
                  value={form.url}
                  onChange={f("url")}
                  className={inputClass("url")}
                />
              </Field>

              <Field label="Image de couverture (URL)">
                <input
                  placeholder="https://..."
                  value={form.cover_url}
                  onChange={f("cover_url")}
                  className={inputClass("cover_url")}
                />
                {form.cover_url && (
                  <img
                    src={form.cover_url}
                    alt="preview"
                    className="mt-2 h-28 w-full object-cover rounded-xl border border-cream-dark"
                    onError={(e) => (e.target.style.display = "none")}
                  />
                )}
              </Field>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-cream-dark flex gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="flex-1 py-2.5 rounded-xl bg-cream-dark hover:bg-peach text-ink-soft font-semibold border border-cream-dark transition-all text-sm"
              >
                Annuler
              </button>
              <button
                onClick={save}
                disabled={isLoading}
                className="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent-light text-white font-semibold shadow-lg shadow-accent/30 transition-all text-sm disabled:opacity-60"
              >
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