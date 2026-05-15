import { useEffect, useState } from "react";
import { Eye, FileText, Calendar, MessageSquare, TrendingUp, LayoutDashboard } from "lucide-react";
import api from "../../utils/api.js";

/* ─────────────────────────────────────────
   Mapping path → { name, icon, category }
───────────────────────────────────────── */
import {
  Home, Settings, BarChart2, Briefcase, Image,
  BookOpen, MessageCircle, FileCheck, CalendarDays, LogIn,
} from "lucide-react";

const PAGE_MAP = {
  "/":                   { name: "Accueil",          icon: Home,          category: "Site" },
  "/services":           { name: "Services",          icon: Briefcase,     category: "Site" },
  "/portfolio":          { name: "Portfolio",         icon: Image,         category: "Site" },
  "/about":              { name: "À propos",          icon: BookOpen,      category: "Site" },
  "/blog":               { name: "Blog",              icon: BookOpen,      category: "Site" },
  "/contact":            { name: "Contact",           icon: MessageCircle, category: "Site" },
  "/quote":              { name: "Demande de devis",  icon: FileCheck,     category: "Site" },
  "/admin":              { name: "Tableau de bord",   icon: LayoutDashboard, category: "Admin" },
  "/admin/login":        { name: "Connexion admin",   icon: LogIn,         category: "Admin" },
  "/admin/stats":        { name: "Statistiques",      icon: BarChart2,     category: "Admin" },
  "/admin/services":     { name: "Gestion services",  icon: Briefcase,     category: "Admin" },
  "/admin/portfolio":    { name: "Gestion portfolio", icon: Image,         category: "Admin" },
  "/admin/blog":         { name: "Gestion blog",      icon: BookOpen,      category: "Admin" },
  "/admin/quotes":       { name: "Devis reçus",       icon: FileCheck,     category: "Admin" },
  "/admin/contacts":     { name: "Messages reçus",    icon: MessageCircle, category: "Admin" },
  "/admin/appointments": { name: "Rendez-vous",       icon: CalendarDays,  category: "Admin" },
};

const getPage = (path) =>
  PAGE_MAP[path] ?? { name: path, icon: Settings, category: "Autre" };

/* ─────────────────────────────────────────
   Couleur du badge catégorie
───────────────────────────────────────── */
const CATEGORY_STYLE = {
  Site:  "bg-sage/40 text-ink/60",
  Admin: "bg-accent/10 text-accent",
  Autre: "bg-ink/8 text-ink/50",
};

/* ─────────────────────────────────────────
   Composant Dashboard
───────────────────────────────────────── */
export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/stats/dashboard")
      .then((r) => setStats(r.data))
      .catch(() => {});
  }, []);

  if (!stats) return (
    <div className="flex items-center justify-center h-48 text-ink/40 text-sm">
      Chargement…
    </div>
  );

  const cards = [
    { label: "Visites",         value: stats.totalVisits,          icon: Eye,           color: "bg-peach" },
    { label: "Devis",           value: stats.totalQuotes,          icon: FileText,      color: "bg-sage" },
    { label: "RDV",             value: stats.totalAppointments,    icon: Calendar,      color: "bg-cream-dark" },
    { label: "Messages",        value: stats.totalContacts,        icon: MessageSquare, color: "bg-peach" },
    { label: "Taux conversion", value: stats.conversionRate + "%", icon: TrendingUp,    color: "bg-accent text-cream" },
  ];

  const maxVisits = Math.max(...(stats.topPages?.map((p) => p.visits) ?? [1]));

  return (
    <div>
      <h1 className="font-display text-4xl mb-8">Dashboard</h1>

      {/* ── Stat cards ── */}
      <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
        {cards.map((c) => (
          <div key={c.label} className={`${c.color} rounded-3xl p-6`}>
            <c.icon className="mb-3" size={20} />
            <p className="text-sm opacity-70">{c.label}</p>
            <p className="font-display text-3xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>

      {/* ── Top pages card ── */}
      <div className="bg-peach rounded-3xl p-7">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-display text-xl font-bold">Pages les plus visitées</h3>
          <span className="text-[10px] uppercase tracking-widest bg-ink/8 text-ink/50 rounded-full px-3 py-1.5">
            Ce mois
          </span>
        </div>

        {/* Rows */}
        <ul className="divide-y divide-ink/7">
          {stats.topPages.map((p, i) => {
            const page = getPage(p.path);
            const PageIcon = page.icon;
            const badgeStyle = CATEGORY_STYLE[page.category] ?? CATEGORY_STYLE["Autre"];
            const barWidth = `${(p.visits / maxVisits) * 100}%`;
            const barOpacity = Math.max(0.35, 1 - i * 0.15);

            return (
              <li key={p.path} className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">

                {/* Rank */}
                <span className={`font-display text-sm font-bold w-5 text-center shrink-0
                  ${i === 0 ? "text-accent" : "text-ink/20"}`}>
                  {i + 1}
                </span>

                {/* Icon */}
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0
                  ${i === 0 ? "bg-accent text-white" : "bg-ink/8 text-ink/50"}`}>
                  <PageIcon size={14} />
                </div>

                {/* Name + bar */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-ink truncate">{page.name}</p>
                    <span className={`text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${badgeStyle}`}>
                      {page.category}
                    </span>
                  </div>
                  <div className="h-[3px] bg-ink/10 rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all duration-700"
                      style={{ width: barWidth, opacity: barOpacity }}
                    />
                  </div>
                </div>

                {/* Visit count */}
                <span className={`font-display text-base font-bold shrink-0
                  ${i === 0 ? "text-accent" : "text-ink"}`}>
                  {p.visits}
                </span>

              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}