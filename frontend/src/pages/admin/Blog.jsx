import { useEffect, useState } from "react";
import { Plus, Trash2, Edit, X, BookOpen } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../utils/api.js";

const empty = {
  slug: "",
  title_fr: "",
  title_en: "",
  excerpt_fr: "",
  excerpt_en: "",
  content_fr: "",
  content_en: "",
  cover_url: "",
  author: "Admin Nova",
  published: true,
};

/* ── Field component — EN DEHORS du composant principal ── */
const Field = ({ label, error, children }) => (
  <div>
    <label className="block text-xs font-bold text-ink-soft mb-1.5 uppercase tracking-wide">{label}</label>
    {children}
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

export default function AdminBlog() {
  const [items, setItems]             = useState([]);
  const [editing, setEditing]         = useState(null);
  const [form, setForm]               = useState(empty);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading]     = useState(false);
  const [errors, setErrors]           = useState({});

  const load = () =>
    api.get("/blog")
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
    if (!form.slug.trim())     e.slug     = "Le slug est requis";
    if (!/^[a-z0-9-]+$/.test(form.slug.trim())) e.slug = "Slug : lettres minuscules, chiffres et tirets uniquement";
    if (!form.title_fr.trim()) e.title_fr = "Le titre FR est requis";
    if (!form.title_en.trim()) e.title_en = "The EN title is required";
    if (!form.content_fr.trim()) e.content_fr = "Le contenu FR est requis";
    if (!form.content_en.trim()) e.content_en = "The EN content is required";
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
      if (editing) {
        await api.put(`/blog/${editing}`, form);
        toast.success("Article mis à jour");
      } else {
        await api.post("/blog", form);
        toast.success("Article publié");
      }
      closeModal(); load();
    } catch (err) {
      toast.error(err?.response?.data?.error || "Erreur");
    } finally { setIsLoading(false); }
  };

  const remove = async (id) => {
    if (!confirm("Supprimer cet article ?")) return;
    try {
      await api.delete(`/blog/${id}`);
      toast.success("Article supprimé"); load();
    } catch { toast.error("Erreur suppression"); }
  };

  return (
    <div className="min-h-screen bg-cream p-8">

      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="font-display text-4xl font-bold text-ink tracking-tight">Blog</h1>
          <p className="text-olive mt-1 text-sm">
            {items.length} article{items.length > 1 ? "s" : ""} publié{items.length > 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 px-5 py-3 bg-accent hover:bg-accent-light text-white font-semibold rounded-2xl shadow-lg shadow-accent/30 transition-all hover:shadow-xl hover:-translate-y-0.5"
        >
          <Plus size={18} />
          Nouvel article
        </button>
      </div>

      {/* ── LIST ── */}
      <div className="space-y-3">
        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-cream-dark rounded-2xl flex items-center justify-center mb-4">
              <BookOpen size={28} className="text-accent" />
            </div>
            <h3 className="font-display text-xl font-bold text-ink mb-1">Aucun article</h3>
            <p className="text-sm text-olive mb-6">Commencez par rédiger votre premier article</p>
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
                  <BookOpen size={20} className="text-accent" />
                )}
              </div>
              <div>
                <p className="font-display font-semibold text-ink text-base leading-tight">{p.title_fr}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-olive bg-cream px-2 py-0.5 rounded-full font-medium">
                    {p.slug}
                  </span>
                  <span className="text-xs text-olive">·</span>
                  <span className="text-xs text-olive">{p.author}</span>
                  {!p.published && (
                    <>
                      <span className="text-xs text-olive">·</span>
                      <span className="text-xs text-olive/60 italic">Brouillon</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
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
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            onClick={closeModal}
          />

          <div className="relative bg-cream border border-cream-dark rounded-3xl w-full max-w-2xl shadow-2xl z-10 flex flex-col max-h-[90vh]">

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
                    {editing ? "Modifier l'article" : "Nouvel article"}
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
                    placeholder="ex: mon-article"
                    value={form.slug}
                    onChange={f("slug")}
                    className={inputClass("slug")}
                  />
                </Field>
                <Field label="Auteur">
                  <input
                    placeholder="Admin Nova"
                    value={form.author}
                    onChange={f("author")}
                    className={inputClass("author")}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Titre FR *" error={errors.title_fr}>
                  <input
                    placeholder="Mon article..."
                    value={form.title_fr}
                    onChange={f("title_fr")}
                    className={inputClass("title_fr")}
                  />
                </Field>
                <Field label="Title EN *" error={errors.title_en}>
                  <input
                    placeholder="My article..."
                    value={form.title_en}
                    onChange={f("title_en")}
                    className={inputClass("title_en")}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Extrait FR" error={errors.excerpt_fr}>
                  <textarea
                    rows={2}
                    placeholder="Résumé en français..."
                    value={form.excerpt_fr}
                    onChange={f("excerpt_fr")}
                    className={`${inputClass("excerpt_fr")} resize-none`}
                  />
                </Field>
                <Field label="Excerpt EN" error={errors.excerpt_en}>
                  <textarea
                    rows={2}
                    placeholder="Summary in English..."
                    value={form.excerpt_en}
                    onChange={f("excerpt_en")}
                    className={`${inputClass("excerpt_en")} resize-none`}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Contenu FR *" error={errors.content_fr}>
                  <textarea
                    rows={6}
                    placeholder="Contenu de l'article en français..."
                    value={form.content_fr}
                    onChange={f("content_fr")}
                    className={`${inputClass("content_fr")} resize-none`}
                  />
                </Field>
                <Field label="Content EN *" error={errors.content_en}>
                  <textarea
                    rows={6}
                    placeholder="Article content in English..."
                    value={form.content_en}
                    onChange={f("content_en")}
                    className={`${inputClass("content_en")} resize-none`}
                  />
                </Field>
              </div>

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

              <label className="flex items-center gap-3 cursor-pointer p-3 bg-cream-dark rounded-xl border border-cream-dark">
                <div
                  onClick={() => setForm((prev) => ({ ...prev, published: !prev.published }))}
                  className={`w-10 h-6 rounded-full transition-all flex items-center px-1 cursor-pointer ${
                    form.published ? "bg-accent" : "bg-sage"
                  }`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform ${form.published ? "translate-x-4" : "translate-x-0"}`} />
                </div>
                <span className="text-sm font-semibold text-ink-soft">
                  {form.published ? "Article publié" : "Brouillon"}
                </span>
              </label>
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
                ) : editing ? "Sauvegarder" : "Publier"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}