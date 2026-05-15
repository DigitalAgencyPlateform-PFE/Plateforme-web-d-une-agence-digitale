import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../utils/api.js";
import { Star } from "lucide-react";

export default function Testimonials() {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState([]);

  useEffect(() => { api.get("/testimonials").then((r) => setItems(r.data)).catch(() => {}); }, []);

  return (
    <section className="section bg-peach">
      <div className="container-x">
        <div className="text-center mb-16">
          <span className="chip">{t("testimonials.tagline")}</span>
          <h2 className="display-xxl text-4xl md:text-6xl mt-4 text-ink">{t("testimonials.title")}</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {items.map((it) => (
            <div key={it.id} className="bg-cream rounded-3xl p-8 shadow-sm">
              <div className="flex gap-1 mb-4">
                {Array.from({ length: it.rating || 5 }).map((_, i) => (
                  <Star key={i} size={16} className="fill-accent text-accent" />
                ))}
              </div>
              <p className="font-display text-xl text-ink mb-6 leading-snug">
                "{i18n.language === "fr" ? it.message_fr : it.message_en}"
              </p>
              <div>
                <p className="font-semibold text-ink">{it.client_name}</p>
                <p className="text-sm text-ink/60">{it.company}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
