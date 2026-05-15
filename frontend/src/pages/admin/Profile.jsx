// =====================================================
// Nova Digital — Frontend : pages/admin/Profile.jsx
// FIX : dispatch événement → mise à jour sidebar AdminLayout
// =====================================================

import { useEffect, useRef, useState, useCallback } from "react";
import {
  User, Mail, Phone, Lock, Camera, Trash2, Eye, EyeOff,
  Save, CheckCircle, AlertCircle, Shield, Sun, Moon,
  Check, X, Upload, Loader2,
} from "lucide-react";
import api from "../../utils/api.js";
import { useTheme } from "../../hooks/useTheme";
import { AVATAR_UPDATED_EVENT } from "../../layouts/AdminLayout.jsx";

// ─────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────
const getInitials = (name = "") =>
  name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

const buildAvatarUrl = (photoUrl) => {
  if (!photoUrl) return null;
  if (photoUrl.startsWith("http://") || photoUrl.startsWith("https://")) return photoUrl;
  const base = (import.meta.env.VITE_API_URL || "http://localhost:5000/api")
    .replace(/\/api\/?$/, "");
  const cleanPath = photoUrl.startsWith("/") ? photoUrl : `/${photoUrl}`;
  return `${base}${cleanPath}`;
};

const PASSWORD_RULES = [
  { label: "8 caractères minimum",  test: (v) => v.length >= 8 },
  { label: "Une majuscule",         test: (v) => /[A-Z]/.test(v) },
  { label: "Une minuscule",         test: (v) => /[a-z]/.test(v) },
  { label: "Un chiffre",            test: (v) => /\d/.test(v) },
  { label: "Un caractère spécial",  test: (v) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(v) },
];

const passwordStrength = (v) => {
  const passed = PASSWORD_RULES.filter((r) => r.test(v)).length;
  if (passed <= 1) return { level: 0, label: "Très faible",  color: "bg-red-500" };
  if (passed === 2) return { level: 1, label: "Faible",      color: "bg-orange-400" };
  if (passed === 3) return { level: 2, label: "Moyen",       color: "bg-yellow-400" };
  if (passed === 4) return { level: 3, label: "Fort",        color: "bg-blue-500" };
  return               { level: 4, label: "Très fort",   color: "bg-green-500" };
};

// ─────────────────────────────────────────────────────
// Toast
// ─────────────────────────────────────────────────────
function Toast({ toasts }) {
  return (
    <div className="fixed top-6 right-6 z-[100] space-y-3 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-medium animate-fade-up pointer-events-auto
          ${t.type === "success" ? "bg-green-500 text-white" : "bg-red-500 text-white"}`}>
          {t.type === "success" ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          {t.message}
        </div>
      ))}
    </div>
  );
}

function Card({ title, icon, children, className = "" }) {
  return (
    <div className={`rounded-3xl p-7 ${className}`}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center text-accent">{icon}</div>
        <h2 className="font-display text-xl">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Field({ label, error, children, className = "" }) {
  return (
    <div className={className}>
      <label className="block text-xs uppercase tracking-widest opacity-50 mb-2">{label}</label>
      {children}
      {error && <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{error}</p>}
    </div>
  );
}

// ─────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────
export default function AdminProfile() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";

  const [user, setUser]     = useState(null);
  const [toasts, setToasts] = useState([]);
  const [savingInfo,   setSavingInfo]   = useState(false);
  const [savingPwd,    setSavingPwd]    = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [info, setInfo]             = useState({ name: "", email: "", phone: "" });
  const [infoErrors, setInfoErrors] = useState({});
  const [pwd, setPwd]               = useState({ current: "", next: "", confirm: "" });
  const [pwdErrors, setPwdErrors]   = useState({});
  const [showPwd, setShowPwd]       = useState({ current: false, next: false, confirm: false });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile]       = useState(null);
  const [cacheBust, setCacheBust]         = useState(Date.now());
  const avatarRef = useRef(null);

  const toast = useCallback((message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  useEffect(() => {
    api.get("/profile/me")
      .then((r) => {
        setUser(r.data);
        setInfo({ name: r.data.name || "", email: r.data.email || "", phone: r.data.phone || "" });
      })
      .catch(() => toast("Impossible de charger le profil", "error"));
  }, []);

  // ── FIX : notifie AdminLayout via CustomEvent ──
  const notifyLayout = useCallback((partial) => {
    window.dispatchEvent(new CustomEvent(AVATAR_UPDATED_EVENT, { detail: partial }));
  }, []);

  // ── Avatar ──
  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { toast("Image trop volumineuse (max 3 Mo)", "error"); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast("Format non supporté", "error"); return; }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleAvatarUpload = async () => {
    if (!avatarFile) return;
    setSavingAvatar(true);
    try {
      const form = new FormData();
      form.append("avatar", avatarFile);
      const { data } = await api.post("/profile/avatar", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const newPhotoUrl = data.photo_url;
      setUser((u) => ({ ...u, photo_url: newPhotoUrl }));
      setCacheBust(Date.now());
      notifyLayout({ photo_url: newPhotoUrl }); // ← sync sidebar
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      setAvatarFile(null);
      setAvatarPreview(null);
      if (avatarRef.current) avatarRef.current.value = "";
      toast("Photo de profil mise à jour ✓");
    } catch (err) {
      toast(err?.response?.data?.error || "Erreur lors de l'upload", "error");
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleAvatarCancel = () => {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null);
    setAvatarPreview(null);
    if (avatarRef.current) avatarRef.current.value = "";
  };

  const handleAvatarDelete = async () => {
    if (!confirm("Supprimer votre photo de profil ?")) return;
    setSavingAvatar(true);
    try {
      await api.delete("/profile/avatar");
      setUser((u) => ({ ...u, photo_url: null }));
      notifyLayout({ photo_url: null }); // ← sync sidebar
      setAvatarPreview(null);
      setAvatarFile(null);
      if (avatarRef.current) avatarRef.current.value = "";
      toast("Photo supprimée");
    } catch {
      toast("Erreur lors de la suppression", "error");
    } finally {
      setSavingAvatar(false);
    }
  };

  // ── Infos ──
  const validateInfo = () => {
    const errs = {};
    if (!info.name.trim() || info.name.trim().length < 2) errs.name = "Nom requis (min 2 caractères)";
    if (!info.email.trim() || !/\S+@\S+\.\S+/.test(info.email)) errs.email = "Email invalide";
    if (info.phone && !/^[+\d\s\-().]{0,40}$/.test(info.phone)) errs.phone = "Numéro invalide";
    return errs;
  };

  const handleInfoSave = async (e) => {
    e.preventDefault();
    const errs = validateInfo();
    if (Object.keys(errs).length) { setInfoErrors(errs); return; }
    setSavingInfo(true);
    try {
      const { data } = await api.put("/profile/info", info);
      setUser(data.user);
      notifyLayout({ name: data.user.name, email: data.user.email }); // ← sync nom sidebar
      setInfoErrors({});
      toast("Informations mises à jour ✓");
    } catch (err) {
      const msg = err?.response?.data?.error;
      if (msg?.includes("email")) setInfoErrors({ email: msg });
      else toast(msg || "Erreur sauvegarde", "error");
    } finally {
      setSavingInfo(false);
    }
  };

  // ── Password ──
  const validatePwd = () => {
    const errs = {};
    if (!pwd.current) errs.current = "Mot de passe actuel requis";
    const failing = PASSWORD_RULES.filter((r) => !r.test(pwd.next));
    if (failing.length) errs.next = failing[0].label;
    if (pwd.next !== pwd.confirm) errs.confirm = "Les mots de passe ne correspondent pas";
    return errs;
  };

  const handlePwdSave = async (e) => {
    e.preventDefault();
    const errs = validatePwd();
    if (Object.keys(errs).length) { setPwdErrors(errs); return; }
    setSavingPwd(true);
    try {
      await api.put("/profile/password", {
        current_password: pwd.current,
        new_password: pwd.next,
        confirm_password: pwd.confirm,
      });
      setPwd({ current: "", next: "", confirm: "" });
      setPwdErrors({});
      toast("Mot de passe modifié ✓");
    } catch (err) {
      const msg = err?.response?.data?.error;
      if (msg?.toLowerCase().includes("actuel")) setPwdErrors({ current: msg });
      else toast(msg || "Erreur", "error");
    } finally {
      setSavingPwd(false);
    }
  };

  const handleThemeToggle = async () => {
    const next = dark ? "light" : "dark";
    toggleTheme(next);
    try { await api.put("/profile/theme", { theme: next }); } catch {}
  };

  // ── Styles ──
  const bg       = dark ? "bg-[#0F1117]"     : "bg-[#F5EFE8]";
  const cardBg   = dark ? "bg-[#1A1D27]"     : "bg-white";
  const textMain = dark ? "text-[#E8E6F0]"   : "text-[#1A1A2E]";
  const textMute = dark ? "text-[#8B8FA8]"   : "text-[#6B7280]";
  const border   = dark ? "border-[#2A2D3E]" : "border-[#E5E7EB]";
  const inputBg  = dark
    ? "bg-[#0F1117] border-[#2A2D3E] text-[#E8E6F0] placeholder-[#4A4D60] focus:border-accent/60"
    : "bg-[#F9F6F2] border-[#E5E7EB] text-[#1A1A2E] placeholder-[#9CA3AF] focus:border-accent/60";

  const inputCls = (err) =>
    `w-full px-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2 focus:ring-accent/20 ${inputBg}
    ${err ? "border-red-500/60 focus:ring-red-500/20" : ""}`;

  const strength = passwordStrength(pwd.next);

  // ── URL avatar finale ──
  const avatarSrc = avatarPreview
    ? avatarPreview
    : user?.photo_url
      ? `${buildAvatarUrl(user.photo_url)}?v=${cacheBust}`
      : null;

  if (!user) {
    return (
      <div className={`min-h-screen ${bg} flex items-center justify-center`}>
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${bg} ${textMain} transition-colors duration-300`}>
      <Toast toasts={toasts} />

      <div className="max-w-5xl mx-auto px-6 py-10">

        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="font-display text-4xl mb-1">Mon Profil</h1>
            <p className={`text-sm ${textMute}`}>Gérez vos informations et préférences</p>
          </div>
          <button onClick={handleThemeToggle}
            className={`flex items-center gap-3 px-5 py-2.5 rounded-2xl border transition-all ${border}
              ${dark ? "bg-[#1A1D27] hover:bg-[#22253A]" : "bg-white hover:bg-gray-50"}`}>
            <div className={`w-10 h-5 rounded-full relative transition-colors ${dark ? "bg-accent" : "bg-gray-200"}`}>
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${dark ? "left-5" : "left-0.5"}`} />
            </div>
            {dark
              ? <><Moon className="w-4 h-4" /><span className="text-sm font-medium">Sombre</span></>
              : <><Sun className="w-4 h-4" /><span className="text-sm font-medium">Clair</span></>}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* COLONNE GAUCHE */}
          <div className="space-y-6">

            <Card title="Photo" icon={<Camera className="w-4 h-4" />} className={`${cardBg} ${border} border`}>
              <div className="flex flex-col items-center gap-5">

                {/* Avatar cliquable */}
                <div className="relative group cursor-pointer" onClick={() => avatarRef.current?.click()}>
                  <div className="w-28 h-28 rounded-full overflow-hidden ring-4 ring-accent/20 bg-accent/10 flex items-center justify-center">
                    {avatarSrc ? (
                      <img src={avatarSrc} alt="Profil" className="w-full h-full object-cover"
                        onError={(e) => { e.target.style.display = "none"; e.target.nextElementSibling.style.display = "flex"; }} />
                    ) : null}
                    <span className="font-display text-3xl text-accent w-full h-full items-center justify-center"
                      style={{ display: avatarSrc ? "none" : "flex" }}>
                      {getInitials(user.name)}
                    </span>
                  </div>
                  <button type="button"
                    className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Camera className="w-6 h-6 text-white" />
                  </button>
                  {savingAvatar && (
                    <div className="absolute inset-0 rounded-full bg-black/60 flex items-center justify-center">
                      <Loader2 className="w-6 h-6 text-white animate-spin" />
                    </div>
                  )}
                </div>

                <input ref={avatarRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />

                {avatarFile ? (
                  <div className="flex gap-2 w-full">
                    <button type="button" onClick={handleAvatarUpload} disabled={savingAvatar}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-accent text-white text-sm font-medium hover:bg-accent-light transition disabled:opacity-50">
                      {savingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      Enregistrer
                    </button>
                    <button type="button" onClick={handleAvatarCancel} disabled={savingAvatar}
                      className={`px-3 rounded-xl border text-sm transition disabled:opacity-50 ${border} ${dark ? "hover:bg-[#2A2D3E]" : "hover:bg-gray-50"}`}>
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 w-full">
                    <button type="button" onClick={() => avatarRef.current?.click()} disabled={savingAvatar}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition disabled:opacity-50 ${border} ${dark ? "hover:bg-[#2A2D3E]" : "hover:bg-gray-50"}`}>
                      <Camera className="w-4 h-4" />
                      {user.photo_url ? "Modifier la photo" : "Ajouter une photo"}
                    </button>
                    {user.photo_url && (
                      <button type="button" onClick={handleAvatarDelete} disabled={savingAvatar}
                        className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-500/30 text-red-400 text-sm hover:bg-red-500/10 transition disabled:opacity-50">
                        {savingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                        Supprimer
                      </button>
                    )}
                  </div>
                )}

                <p className={`text-xs text-center ${textMute}`}>JPEG, PNG ou WebP — max 3 Mo<br />Redimensionné en 256×256 px</p>
              </div>
            </Card>

            {/* Infos rapides */}
            <div className={`${cardBg} ${border} border rounded-3xl p-6 space-y-3`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-accent/10 flex items-center justify-center shrink-0 ring-2 ring-accent/20">
                  {avatarSrc ? (
                    <img src={avatarSrc} alt="" className="w-full h-full object-cover"
                      onError={(e) => { e.target.style.display = "none"; e.target.nextElementSibling.style.display = "flex"; }} />
                  ) : null}
                  <span className="text-accent text-xs font-bold w-full h-full items-center justify-center"
                    style={{ display: avatarSrc ? "none" : "flex" }}>
                    {getInitials(user.name)}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{user.name}</p>
                  <p className={`text-xs ${textMute} truncate`}>{user.email}</p>
                </div>
              </div>
              <div className={`text-xs ${textMute} flex items-center gap-2 pt-1`}>
                <Shield className="w-3 h-3 text-accent" />
                <span className="capitalize">{user.role}</span>
                <span className="ml-auto opacity-50">
                  Depuis {new Date(user.created_at).toLocaleDateString("fr-FR", { year: "numeric", month: "short" })}
                </span>
              </div>
            </div>
          </div>

          {/* COLONNE DROITE */}
          <div className="lg:col-span-2 space-y-6">

            {/* Informations personnelles */}
            <Card title="Informations personnelles" icon={<User className="w-4 h-4" />} className={`${cardBg} ${border} border`}>
              <form onSubmit={handleInfoSave} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Field label="Nom complet" error={infoErrors.name}>
                    <div className="relative">
                      <User className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${textMute}`} />
                      <input type="text" value={info.name}
                        onChange={(e) => { setInfo((f) => ({ ...f, name: e.target.value })); setInfoErrors((fe) => ({ ...fe, name: undefined })); }}
                        placeholder="Votre nom complet" className={`${inputCls(infoErrors.name)} pl-11`} />
                    </div>
                  </Field>
                  <Field label="Téléphone" error={infoErrors.phone}>
                    <div className="relative">
                      <Phone className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${textMute}`} />
                      <input type="tel" value={info.phone}
                        onChange={(e) => { setInfo((f) => ({ ...f, phone: e.target.value })); setInfoErrors((fe) => ({ ...fe, phone: undefined })); }}
                        placeholder="+216 XX XXX XXX" className={`${inputCls(infoErrors.phone)} pl-11`} />
                    </div>
                  </Field>
                  <Field label="Adresse email" error={infoErrors.email} className="md:col-span-2">
                    <div className="relative">
                      <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${textMute}`} />
                      <input type="email" value={info.email}
                        onChange={(e) => { setInfo((f) => ({ ...f, email: e.target.value })); setInfoErrors((fe) => ({ ...fe, email: undefined })); }}
                        placeholder="admin@novadigital.tn" className={`${inputCls(infoErrors.email)} pl-11`} />
                    </div>
                  </Field>
                </div>
                <div className="flex justify-end pt-2">
                  <button type="submit" disabled={savingInfo}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white font-medium text-sm hover:bg-accent-light transition disabled:opacity-50">
                    {savingInfo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Enregistrer
                  </button>
                </div>
              </form>
            </Card>

            {/* Mot de passe */}
            <Card title="Sécurité & mot de passe" icon={<Lock className="w-4 h-4" />} className={`${cardBg} ${border} border`}>
              <form onSubmit={handlePwdSave} className="space-y-5">
                <Field label="Mot de passe actuel" error={pwdErrors.current}>
                  <div className="relative">
                    <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${textMute}`} />
                    <input type={showPwd.current ? "text" : "password"} value={pwd.current}
                      onChange={(e) => { setPwd((f) => ({ ...f, current: e.target.value })); setPwdErrors((fe) => ({ ...fe, current: undefined })); }}
                      placeholder="••••••••" className={`${inputCls(pwdErrors.current)} pl-11 pr-11`} />
                    <button type="button" onClick={() => setShowPwd((s) => ({ ...s, current: !s.current }))}
                      className={`absolute right-4 top-1/2 -translate-y-1/2 ${textMute} hover:text-accent transition`}>
                      {showPwd.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </Field>

                <Field label="Nouveau mot de passe" error={pwdErrors.next}>
                  <div className="relative">
                    <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${textMute}`} />
                    <input type={showPwd.next ? "text" : "password"} value={pwd.next}
                      onChange={(e) => { setPwd((f) => ({ ...f, next: e.target.value })); setPwdErrors((fe) => ({ ...fe, next: undefined })); }}
                      placeholder="••••••••" className={`${inputCls(pwdErrors.next)} pl-11 pr-11`} />
                    <button type="button" onClick={() => setShowPwd((s) => ({ ...s, next: !s.next }))}
                      className={`absolute right-4 top-1/2 -translate-y-1/2 ${textMute} hover:text-accent transition`}>
                      {showPwd.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {pwd.next && (
                    <div className="mt-3 space-y-2">
                      <div className="flex gap-1">
                        {[0,1,2,3,4].map((i) => (
                          <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-300 ${i <= strength.level ? strength.color : dark ? "bg-[#2A2D3E]" : "bg-gray-100"}`} />
                        ))}
                      </div>
                      <p className={`text-xs ${textMute}`}>Force : <span className="font-medium">{strength.label}</span></p>
                      <ul className="grid grid-cols-2 gap-1">
                        {PASSWORD_RULES.map((rule) => {
                          const ok = rule.test(pwd.next);
                          return (
                            <li key={rule.label} className={`flex items-center gap-1.5 text-xs transition-colors ${ok ? "text-green-400" : textMute}`}>
                              {ok ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0 opacity-40" />}
                              {rule.label}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </Field>

                <Field label="Confirmer le nouveau mot de passe" error={pwdErrors.confirm}>
                  <div className="relative">
                    <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${textMute}`} />
                    <input type={showPwd.confirm ? "text" : "password"} value={pwd.confirm}
                      onChange={(e) => { setPwd((f) => ({ ...f, confirm: e.target.value })); setPwdErrors((fe) => ({ ...fe, confirm: undefined })); }}
                      placeholder="••••••••" className={`${inputCls(pwdErrors.confirm)} pl-11 pr-11`} />
                    <button type="button" onClick={() => setShowPwd((s) => ({ ...s, confirm: !s.confirm }))}
                      className={`absolute right-4 top-1/2 -translate-y-1/2 ${textMute} hover:text-accent transition`}>
                      {showPwd.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    {pwd.confirm && pwd.next === pwd.confirm && (
                      <CheckCircle className="absolute right-11 top-1/2 -translate-y-1/2 w-4 h-4 text-green-400" />
                    )}
                  </div>
                </Field>

                <div className="flex justify-end pt-2">
                  <button type="submit" disabled={savingPwd}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white font-medium text-sm hover:bg-accent-light transition disabled:opacity-50">
                    {savingPwd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                    Changer le mot de passe
                  </button>
                </div>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}