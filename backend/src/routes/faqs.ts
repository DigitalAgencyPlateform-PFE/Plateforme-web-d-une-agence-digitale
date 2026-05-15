// =====================================================
// Nova Digital — routes/faqs.ts
// Backend FAQ : CRUD + reorder + toggle actif
// =====================================================

import { Router, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { authenticate, requireAdmin, AuthRequest } from "../middleware/auth";

const router = Router();
const prisma = new PrismaClient();

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

interface FaqBody {
  question_fr: string;
  question_en?: string | null;
  answer_fr: string;
  answer_en?: string | null;
  category?: string | null;
  position?: number;
  active?: boolean;
}

interface ReorderBody {
  order: { id: number; position: number }[];
}

// ─────────────────────────────────────────────
// VISITEUR — GET /faqs
// Retourne uniquement les FAQs actives, triées par position
// ─────────────────────────────────────────────

router.get("/", async (_req: AuthRequest, res: Response) => {
  try {
    const faqs = await prisma.faq.findMany({
      where: { active: true },
      orderBy: { position: "asc" },
      select: {
        id:          true,
        question_fr: true,
        question_en: true,
        answer_fr:   true,
        answer_en:   true,
        category:    true,
        position:    true,
      },
    });
    return res.json(faqs);
  } catch (err) {
    console.error("[GET /faqs]", err);
    return res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─────────────────────────────────────────────
// ADMIN — GET /faqs/admin/all
// ─────────────────────────────────────────────

router.get(
  "/admin/all",
  authenticate,
  requireAdmin,
  async (_req: AuthRequest, res: Response) => {
    try {
      const faqs = await prisma.faq.findMany({
        orderBy: { position: "asc" },
      });
      return res.json(faqs);
    } catch (err) {
      console.error("[GET /faqs/admin/all]", err);
      return res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────
// ADMIN — POST /faqs
// ─────────────────────────────────────────────

router.post(
  "/",
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res: Response) => {
    const {
      question_fr,
      question_en,
      answer_fr,
      answer_en,
      category,
      position,
      active = true,
    } = req.body as FaqBody;

    if (!question_fr?.trim()) {
      return res.status(400).json({ error: "question_fr est obligatoire" });
    }
    if (!answer_fr?.trim()) {
      return res.status(400).json({ error: "answer_fr est obligatoire" });
    }

    try {
      const lastPosition =
        position !== undefined ? Number(position) : await prisma.faq.count();

      const faq = await prisma.faq.create({
        data: {
          question_fr: question_fr.trim(),
          question_en: question_en?.trim() ?? null,
          answer_fr:   answer_fr.trim(),
          answer_en:   answer_en?.trim() ?? null,
          category:    category?.trim()   ?? null,
          position:    lastPosition,
          active,
        },
      });

      return res.status(201).json(faq);
    } catch (err) {
      console.error("[POST /faqs]", err);
      return res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────
// ADMIN — PUT /faqs/reorder
// Body: { order: [{ id, position }] }
// ─────────────────────────────────────────────

router.put(
  "/reorder",
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res: Response) => {
    const { order } = req.body as ReorderBody;

    if (!Array.isArray(order) || order.length === 0) {
      return res.status(400).json({ error: "order[] est obligatoire" });
    }

    try {
      await prisma.$transaction(
        order.map(({ id, position }) =>
          prisma.faq.update({
            where: { id: Number(id) },
            data:  { position: Number(position) },
          })
        )
      );
      return res.json({ success: true });
    } catch (err) {
      console.error("[PUT /faqs/reorder]", err);
      return res.status(500).json({ error: "Erreur lors du réordonnancement" });
    }
  }
);

// ─────────────────────────────────────────────
// ADMIN — PUT /faqs/:id
// ─────────────────────────────────────────────

router.put(
  "/:id",
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "ID invalide" });
    }

    const {
      question_fr,
      question_en,
      answer_fr,
      answer_en,
      category,
      position,
      active,
    } = req.body as Partial<FaqBody>;

    if (question_fr !== undefined && !question_fr.trim()) {
      return res.status(400).json({ error: "question_fr ne peut pas être vide" });
    }
    if (answer_fr !== undefined && !answer_fr.trim()) {
      return res.status(400).json({ error: "answer_fr ne peut pas être vide" });
    }

    try {
      const existing = await prisma.faq.findUnique({ where: { id } });
      if (!existing) {
        return res.status(404).json({ error: "FAQ introuvable" });
      }

      // Construire l'objet data uniquement avec les champs fournis
      const data: Parameters<typeof prisma.faq.update>[0]["data"] = {};

      if (question_fr !== undefined) data.question_fr = question_fr.trim();
      if (question_en !== undefined) data.question_en = question_en?.trim() ?? null;
      if (answer_fr   !== undefined) data.answer_fr   = answer_fr.trim();
      if (answer_en   !== undefined) data.answer_en   = answer_en?.trim()   ?? null;
      if (category    !== undefined) data.category    = category?.trim()    ?? null;
      if (position    !== undefined) data.position    = Number(position);
      if (active      !== undefined) data.active      = active;

      const updated = await prisma.faq.update({ where: { id }, data });
      return res.json(updated);
    } catch (err) {
      console.error("[PUT /faqs/:id]", err);
      return res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────
// ADMIN — DELETE /faqs/:id
// ─────────────────────────────────────────────

router.delete(
  "/:id",
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "ID invalide" });
    }

    try {
      const existing = await prisma.faq.findUnique({ where: { id } });
      if (!existing) {
        return res.status(404).json({ error: "FAQ introuvable" });
      }

      await prisma.faq.delete({ where: { id } });

      // Réordonner pour éviter les trous de position
      const remaining = await prisma.faq.findMany({ orderBy: { position: "asc" } });
      await prisma.$transaction(
        remaining.map((faq, index) =>
          prisma.faq.update({ where: { id: faq.id }, data: { position: index } })
        )
      );

      return res.json({ success: true });
    } catch (err) {
      console.error("[DELETE /faqs/:id]", err);
      return res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

export default router;