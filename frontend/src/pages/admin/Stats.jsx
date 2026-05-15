import { useEffect, useState } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import api from "../../utils/api.js";

export default function Stats() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get("/stats/dashboard").then((r) => setStats(r.data)); }, []);
  if (!stats) return <p>Chargement...</p>;

  return (
    <div>
      <h1 className="display-xxl text-4xl mb-8">Statistiques</h1>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-peach rounded-3xl p-6">
          <h3 className="font-display text-2xl mb-4">Visites (14 derniers jours)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={stats.visitsByDay}>
              <CartesianGrid stroke="#1A1A2E20" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="visits" stroke="#FF6B35" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-peach rounded-3xl p-6">
          <h3 className="font-display text-2xl mb-4">Top pages</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.topPages}>
              <CartesianGrid stroke="#1A1A2E20" />
              <XAxis dataKey="path" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="visits" fill="#1A1A2E" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="bg-ink text-cream rounded-3xl p-6"><p className="text-sm opacity-70">Newsletter</p><p className="display-xxl text-3xl">{stats.totalSubscribers}</p></div>
        <div className="bg-accent text-cream rounded-3xl p-6"><p className="text-sm opacity-70">Devis acceptés</p><p className="display-xxl text-3xl">{stats.quotesAccepted}</p></div>
        <div className="bg-sage rounded-3xl p-6"><p className="text-sm opacity-70">Conversion</p><p className="display-xxl text-3xl">{stats.conversionRate}%</p></div>
      </div>
    </div>
  );
}
