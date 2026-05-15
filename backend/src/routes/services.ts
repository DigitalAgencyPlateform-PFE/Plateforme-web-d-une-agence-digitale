// ============================================================
//  Nova Digital — routes/services.ts
//  Gestion des services + questions dynamiques
// ============================================================

import { Router, Request, Response } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

// ─── PUBLIC ───────────────────────────────────────────────────────────────────

// GET /services — liste des services actifs + leurs questions actives
router.get("/", async (_req: Request, res: Response) => {
  try {
    const services = await prisma.service.findMany({
      where: { active: true },
      include: {
        questions: {
          where: { active: true },
          orderBy: { order: "asc" },
        },
      },
      orderBy: { id: "asc" },
    });
    res.json(services);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// GET /services/:slug — détail public d'un service
router.get("/:slug", async (req: Request, res: Response) => {
  try {
    const service = await prisma.service.findUnique({
      where: { slug: req.params.slug },
      include: {
        questions: {
          where: { active: true },
          orderBy: { order: "asc" },
        },
      },
    });
    if (!service || !service.active)
      return res.status(404).json({ error: "Service introuvable." });
    res.json(service);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// ─── ADMIN — SERVICES ─────────────────────────────────────────────────────────

// GET /services/admin/all — tous les services (actifs + inactifs)
router.get("/admin/all", authenticate, requireAdmin, async (_req: Request, res: Response) => {
  try {
    const services = await prisma.service.findMany({
      include: {
        questions: {
          orderBy: { order: "asc" },
        },
      },
      orderBy: { id: "asc" },
    });
    res.json(services);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// POST /services — créer un service
router.post("/", authenticate, requireAdmin, async (req: Request, res: Response) => {
  const {
    slug, title_fr, title_en,
    excerpt_fr, excerpt_en,
    description_fr, description_en,
    icon, image_url, base_price, active,
  } = req.body;

  if (!slug || !title_fr || !title_en) {
    return res.status(400).json({ error: "Slug, titre FR et titre EN sont obligatoires." });
  }

  try {
    const service = await prisma.service.create({
      data: {
        slug,
        title_fr,
        title_en,
        excerpt_fr:     excerpt_fr     || null,
        excerpt_en:     excerpt_en     || null,
        description_fr: description_fr || null,
        description_en: description_en || null,
        icon:           icon           || null,
        image_url:      image_url      || null,
        base_price:     base_price ? Number(base_price) : 0,
        active:         active !== undefined ? Boolean(active) : true,
      },
    });
    res.status(201).json(service);
  } catch (err: any) {
    if (err.code === "P2002") {
      return res.status(400).json({ error: "Ce slug existe déjà." });
    }
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// PUT /services/:id — modifier un service
router.put("/:id", authenticate, requireAdmin, async (req: Request, res: Response) => {
  const {
    slug, title_fr, title_en,
    excerpt_fr, excerpt_en,
    description_fr, description_en,
    icon, image_url, base_price, active,
  } = req.body;

  try {
    const service = await prisma.service.update({
      where: { id: Number(req.params.id) },
      data: {
        slug,
        title_fr,
        title_en,
        excerpt_fr:     excerpt_fr     || null,
        excerpt_en:     excerpt_en     || null,
        description_fr: description_fr || null,
        description_en: description_en || null,
        icon:           icon           || null,
        image_url:      image_url      || null,
        base_price:     base_price ? Number(base_price) : 0,
        active:         active !== undefined ? Boolean(active) : true,
      },
    });
    res.json(service);
  } catch (err: any) {
    if (err.code === "P2025") return res.status(404).json({ error: "Service introuvable." });
    if (err.code === "P2002") return res.status(400).json({ error: "Ce slug existe déjà." });
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// DELETE /services/:id — supprimer un service (cascade sur les questions)
router.delete("/:id", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    await prisma.service.delete({ where: { id: Number(req.params.id) } });
    res.json({ ok: true, message: "Service supprimé." });
  } catch (err: any) {
    if (err.code === "P2025") return res.status(404).json({ error: "Service introuvable." });
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// ─── ADMIN — QUESTIONS ────────────────────────────────────────────────────────

// GET /services/:id/questions — liste des questions d'un service
router.get("/:id/questions", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const questions = await prisma.serviceQuestion.findMany({
      where: { serviceId: Number(req.params.id) },
      orderBy: { order: "asc" },
    });
    res.json(questions);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// POST /services/:id/questions — ajouter une question à un service
router.post("/:id/questions", authenticate, requireAdmin, async (req: Request, res: Response) => {
  const serviceId = Number(req.params.id);
  const {
    label_fr, label_en, field_type,
    options_fr, options_en,
    required, active, order,
  } = req.body;

  if (!label_fr || !label_en) {
    return res.status(400).json({ error: "Les labels FR et EN sont obligatoires." });
  }

  const validTypes = ["text", "textarea", "radio", "checkbox", "select"];
  if (field_type && !validTypes.includes(field_type)) {
    return res.status(400).json({ error: `field_type invalide. Valeurs : ${validTypes.join(", ")}` });
  }

  try {
    // Vérifier que le service existe
    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service) return res.status(404).json({ error: "Service introuvable." });

    // Déterminer le prochain ordre si non fourni
    const maxOrder = await prisma.serviceQuestion.aggregate({
      where: { serviceId },
      _max: { order: true },
    });
    const nextOrder = order !== undefined ? Number(order) : (maxOrder._max.order ?? 0) + 1;

    const question = await prisma.serviceQuestion.create({
      data: {
        serviceId,
        label_fr,
        label_en,
        field_type: field_type || "text",
        options_fr: options_fr
          ? (typeof options_fr === "string" ? options_fr : JSON.stringify(options_fr))
          : null,
        options_en: options_en
          ? (typeof options_en === "string" ? options_en : JSON.stringify(options_en))
          : null,
        required: required !== undefined ? Boolean(required) : false,
        active:   active   !== undefined ? Boolean(active)   : true,
        order:    nextOrder,
      },
    });
    res.status(201).json(question);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// PUT /services/:id/questions/:qid — modifier une question
router.put("/:id/questions/:qid", authenticate, requireAdmin, async (req: Request, res: Response) => {
  const { qid } = req.params;
  const {
    label_fr, label_en, field_type,
    options_fr, options_en,
    required, active, order,
  } = req.body;

  try {
    const question = await prisma.serviceQuestion.update({
      where: { id: Number(qid) },
      data: {
        label_fr,
        label_en,
        field_type,
        options_fr: options_fr
          ? (typeof options_fr === "string" ? options_fr : JSON.stringify(options_fr))
          : null,
        options_en: options_en
          ? (typeof options_en === "string" ? options_en : JSON.stringify(options_en))
          : null,
        required: required !== undefined ? Boolean(required) : undefined,
        active:   active   !== undefined ? Boolean(active)   : undefined,
        order:    order     !== undefined ? Number(order)     : undefined,
      },
    });
    res.json(question);
  } catch (err: any) {
    if (err.code === "P2025") return res.status(404).json({ error: "Question introuvable." });
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// DELETE /services/:id/questions/:qid — supprimer une question
router.delete("/:id/questions/:qid", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    await prisma.serviceQuestion.delete({ where: { id: Number(req.params.qid) } });
    res.json({ ok: true, message: "Question supprimée." });
  } catch (err: any) {
    if (err.code === "P2025") return res.status(404).json({ error: "Question introuvable." });
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// PUT /services/:id/questions/reorder — réordonner les questions
router.put("/:id/questions/reorder", authenticate, requireAdmin, async (req: Request, res: Response) => {
  // body: { order: [{ id: 1, order: 0 }, { id: 2, order: 1 }, ...] }
  const { order } = req.body;
  if (!Array.isArray(order)) {
    return res.status(400).json({ error: "order doit être un tableau." });
  }

  try {
    await Promise.all(
      order.map(({ id, order: o }: { id: number; order: number }) =>
        prisma.serviceQuestion.update({
          where: { id: Number(id) },
          data:  { order: Number(o) },
        })
      )
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur." });
  }
});

export default router;