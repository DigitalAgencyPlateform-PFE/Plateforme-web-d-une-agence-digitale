// =====================================================
// Nova Digital — Frontend : layouts/AdminLayout.jsx
// FIX : affichage photo de profil + sync après upload
// =====================================================

import { Outlet, Navigate, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import {
  LayoutDashboard, Briefcase, FileText, Image,
  MessageSquare, LogOut, UserCircle, Sun, Moon,
  ChevronRight, UserSearch, Mail, HelpCircle
} from "lucide-react";
import api from "../utils/api.js";
import { useTheme } from "../hooks/useTheme.jsx";

// ─────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────
const getInitials = (name = "") =>
  name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/**
 * FIX CRITIQUE : Construit l'URL complète de l'avatar
 * Gère : URL absolue, chemin relatif, VITE_API_URL mal formée
 */
const buildAvatarUrl = (photoUrl) => {
  if (!photoUrl) return null;
  // Déjà une URL absolue → on retourne telle quelle
  if (photoUrl.startsWith("http://") || photoUrl.startsWith("https://")) {
    return photoUrl;
  }
  // Retire /api de la base URL (on veut servir /uploads/... pas /api/uploads/...)
  const base = (import.meta.env.VITE_API_URL || "http://localhost:5000/api")
    .replace(/\/api\/?$/, "");
  const cleanPath = photoUrl.startsWith("/") ? photoUrl : `/${photoUrl}`;
  return `${base}${cleanPath}`;
};

// ─────────────────────────────────────────────────────
// Clé d'événement pour notifier le layout depuis Profile.jsx
// ─────────────────────────────────────────────────────
export const AVATAR_UPDATED_EVENT = "nova:avatar-updated";

// ─────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────
export default function AdminLayout() {
  const navigate = useNavigate();
  const token = localStorage.getItem("nova_token");
  if (!token) return <Navigate to="/admin/login" replace />;

  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";

  const [user, setUser]           = useState(null);
  // FIX : timestamp pour invalider le cache navigateur après upload
  const [cacheBust, setCacheBust] = useState(Date.now());

  // ── Charge le profil au montage ──
  useEffect(() => {
    api.get("/profile/me")
      .then((r) => setUser(r.data))
      .catch(() => {});
  }, []);

  // ── FIX : écoute l'événement émis par Profile.jsx après upload ──
  // Quand l'admin change sa photo, Profile.jsx dispatch cet event
  // et le layout met à jour l'avatar dans la sidebar automatiquement
  useEffect(() => {
    const handler = (e) => {
      const { photo_url, name, email } = e.detail || {};
      setUser((prev) => prev ? { ...prev, ...(photo_url !== undefined && { photo_url }), ...(name && { name }), ...(email && { email }) } : prev);
      setCacheBust(Date.now()); // invalide le cache de l'image
    };

    window.addEventListener(AVATAR_UPDATED_EVENT, handler);
    return () => window.removeEventListener(AVATAR_UPDATED_EVENT, handler);
  }, []);

  const logout = () => {
    localStorage.removeItem("nova_token");
    navigate("/admin/login");
  };

  const links = [
    { to: "/admin",              label: "Dashboard",   icon: LayoutDashboard, end: true },
    { to: "/admin/services",     label: "Services",    icon: Briefcase },
    { to: "/admin/blog",         label: "Blog",        icon: FileText },
    { to: "/admin/portfolio",    label: "Portfolio",   icon: Image },
    { to: "/admin/requests",     label: "Devis & RDV", icon: MessageSquare },
    { to: "/admin/recruitment",  label: "Recrutement", icon: UserSearch },
    { to: "/admin/newsletter",   label: "Newsletter",  icon: Mail },
    { to: "/admin/faq",          label: "FAQ",         icon: HelpCircle },
  ];

  const sidebarBg = dark ? "bg-[#0D0F17]" : "bg-ink";
  const mainBg    = dark ? "bg-[#0F1117]" : "bg-cream";
  const divider   = dark ? "border-white/5" : "border-white/10";

  // FIX : utilise buildAvatarUrl + cache bust
  const avatarSrc = user?.photo_url
    ? `${buildAvatarUrl(user.photo_url)}?v=${cacheBust}`
    : null;

  return (
    <div className={`min-h-screen flex transition-colors duration-300 ${mainBg}`}>

      {/* SIDEBAR */}
      <aside className={`w-64 ${sidebarBg} text-cream flex flex-col shrink-0 transition-colors duration-300`}>

        {/* Logo */}
        <div className={`px-6 py-6 border-b ${divider}`}>
          <h1 className="font-display text-2xl">
            Nova<span className="text-accent">.</span>
            <span className="text-xs font-sans font-normal text-cream/40 ml-1 tracking-widest uppercase">Admin</span>
          </h1>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-5 space-y-0.5 overflow-y-auto">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150
                ${isActive
                  ? "bg-accent text-cream shadow-lg shadow-accent/25"
                  : "text-cream/60 hover:text-cream hover:bg-white/5"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <l.icon size={17} className="shrink-0" />
                  <span className="flex-1">{l.label}</span>
                  {isActive && <ChevronRight size={13} className="opacity-60" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bas sidebar */}
        <div className={`px-3 pb-5 pt-3 border-t ${divider} space-y-1`}>

          {/* Toggle Dark / Light */}
          <button
            onClick={() => toggleTheme()}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-cream/60 hover:text-cream hover:bg-white/5 text-sm transition"
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
            <span className="flex-1 text-left">{dark ? "Mode clair" : "Mode sombre"}</span>
            <div className={`w-8 h-4 rounded-full relative transition-colors ${dark ? "bg-accent" : "bg-white/20"}`}>
              <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all ${dark ? "left-4" : "left-0.5"}`} />
            </div>
          </button>

          {/* Lien Profil + Avatar */}
          <NavLink
            to="/admin/profile"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all
              ${isActive ? "bg-white/10 text-cream" : "text-cream/60 hover:text-cream hover:bg-white/5"}`
            }
          >
            {/* FIX : avatar avec fallback propre sur erreur */}
            <div className="w-7 h-7 rounded-full overflow-hidden bg-accent/20 flex items-center justify-center shrink-0 ring-1 ring-white/10">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt=""
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Si l'image échoue (404, réseau...) → affiche les initiales
                    e.target.style.display = "none";
                    e.target.nextElementSibling.style.display = "flex";
                  }}
                />
              ) : null}
              <span
                className="text-accent text-xs font-bold w-full h-full items-center justify-center"
                style={{ display: avatarSrc ? "none" : "flex" }}
              >
                {getInitials(user?.name)}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <p className="truncate">{user?.name || "Mon profil"}</p>
              {user?.role && <p className="text-[10px] text-cream/30 capitalize">{user.role}</p>}
            </div>
            <UserCircle size={14} className="shrink-0 opacity-40" />
          </NavLink>

          {/* Déconnexion */}
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-cream/50 hover:text-red-400 hover:bg-red-500/10 text-sm transition"
          >
            <LogOut size={17} />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 p-10 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}