// ============================================================
//  Nova Digital — Route de recherche globale
//  GET /api/search?q=terme&lang=fr&type=all|services|portfolio|blog
// ============================================================

import { Router, Request, Response } from "express";
import { prisma } from "../utils/prisma";

const router = Router();

// ── Types ──────────────────────────────────────────────────
type SearchType = "all" | "services" | "portfolio" | "blog";

interface SearchResult {
  id: number;
  type: "service" | "portfolio" | "blog";
  title: string;
  excerpt: string;
  slug: string;
  image_url?: string | null;
  category?: string | null;
  relevance: number;           // score simple pour le tri
}

// ── Helpers ────────────────────────────────────────────────

/** Calcule un score de pertinence basique (titre = 2pts, excerpt = 1pt) */
function score(q: string, title: string, excerpt: string): number {
  const needle = q.toLowerCase();
  let s = 0;
  if (title.toLowerCase().includes(needle)) s += 2;
  if (excerpt.toLowerCase().includes(needle)) s += 1;
  return s;
}

/** Tronque l'extrait et met en surbrillance le terme recherché */
function highlight(text: string | null | undefined, q: string, maxLen = 160): string {
  if (!text) return "";
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text.slice(0, maxLen) + (text.length > maxLen ? "…" : "");
  const start = Math.max(0, idx - 60);
  const end = Math.min(text.length, idx + q.length + 60);
  return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
}

// ── Route principale ───────────────────────────────────────
router.get("/", async (req: Request, res: Response) => {
  const q = ((req.query.q as string) || "").trim();
  const lang: "fr" | "en" = (req.query.lang as string) === "en" ? "en" : "fr";
  const type: SearchType = (["all", "services", "portfolio", "blog"].includes(
    req.query.type as string
  )
    ? req.query.type
    : "all") as SearchType;

  // Retour immédiat si requête vide ou trop courte
  if (q.length < 2) {
    return res.json({ q, results: [], total: 0, suggestions: [] });
  }

  const results: SearchResult[] = [];

  // ── Services ──────────────────────────────────────────────
  if (type === "all" || type === "services") {
    const services = await prisma.service.findMany({
      where: {
        active: true,
        OR: [
          { title_fr: { contains: q } },
          { title_en: { contains: q } },
          { excerpt_fr: { contains: q } },
          { excerpt_en: { contains: q } },
          { description_fr: { contains: q } },
          { description_en: { contains: q } },
        ],
      },
      select: {
        id: true,
        slug: true,
        title_fr: true,
        title_en: true,
        excerpt_fr: true,
        excerpt_en: true,
        image_url: true,
      },
    });

    for (const s of services) {
      const title = lang === "en" ? s.title_en : s.title_fr;
      const excerpt = lang === "en" ? s.excerpt_en : s.excerpt_fr;
      results.push({
        id: s.id,
        type: "service",
        title,
        excerpt: highlight(excerpt, q),
        slug: `/services/${s.slug}`,
        image_url: s.image_url,
        relevance: score(q, title, excerpt ?? ""),
      });
    }
  }

  // ── Portfolio ──────────────────────────────────────────────
  if (type === "all" || type === "portfolio") {
    const portfolio = await prisma.portfolio.findMany({
      where: {
        OR: [
          { title: { contains: q } },
          { client: { contains: q } },
          { category: { contains: q } },
          { description_fr: { contains: q } },
          { description_en: { contains: q } },
        ],
      },
      select: {
        id: true,
        slug: true,
        title: true,
        client: true,
        category: true,
        description_fr: true,
        description_en: true,
        cover_url: true,
      },
    });

    for (const p of portfolio) {
      const desc = lang === "en" ? p.description_en : p.description_fr;
      results.push({
        id: p.id,
        type: "portfolio",
        title: p.title,
        excerpt: highlight(desc, q),
        slug: `/portfolio`,
        image_url: p.cover_url,
        category: p.category,
        relevance: score(q, p.title, desc ?? ""),
      });
    }
  }

  // ── Blog ──────────────────────────────────────────────────
  if (type === "all" || type === "blog") {
    const posts = await prisma.blogPost.findMany({
      where: {
        published: true,
        OR: [
          { title_fr: { contains: q } },
          { title_en: { contains: q } },
          { excerpt_fr: { contains: q } },
          { excerpt_en: { contains: q } },
          { content_fr: { contains: q } },
          { content_en: { contains: q } },
        ],
      },
      select: {
        id: true,
        slug: true,
        title_fr: true,
        title_en: true,
        excerpt_fr: true,
        excerpt_en: true,
        cover_url: true,
        author: true,
        published_at: true,
      },
    });

    for (const b of posts) {
      const title = lang === "en" ? b.title_en : b.title_fr;
      const excerpt = lang === "en" ? b.excerpt_en : b.excerpt_fr;
      results.push({
        id: b.id,
        type: "blog",
        title,
        excerpt: highlight(excerpt, q),
        slug: `/blog/${b.slug}`,
        image_url: b.cover_url,
        relevance: score(q, title, excerpt ?? ""),
      });
    }
  }

  // ── Tri par pertinence décroissante ───────────────────────
  results.sort((a, b) => b.relevance - a.relevance);

  // ── Suggestions (termes alternatifs depuis les titres) ─────
  const suggestions: string[] = [];

  return res.json({
    q,
    total: results.length,
    results,
    suggestions,
  });
});

export default router;