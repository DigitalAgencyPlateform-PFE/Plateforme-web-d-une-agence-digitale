// ========================================================
//  Nova Digital — routes/serviceQuestions.ts
//  Gestion CRUD complète des questions de services
//  Routes dédiées et modulaires
// ========================================================

import { Router, Request, Response } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

// ─────────────────────────────────────────────────────────────
//  Middlewares de validation
// ─────────────────────────────────────────────────────────────

const validateQuestionInput = (req: Request, res: Response, next: Function) => {
  const { label_fr, label_en, field_type } = req.body;

  if (!label_fr?.trim() || !label_en?.trim()) {
    return res.status(400).json({
      error: "Les libellés FR et EN sont obligatoires."
    });
  }

  const validTypes = ["text", "textarea", "radio", "checkbox", "select"];
  if (field_type && !validTypes.includes(field_type)) {
    return res.status(400).json({
      error: `Type de champ invalide. Valeurs autorisées : ${validTypes.join(", ")}`
    });
  }

  next();
};

// ─────────────────────────────────────────────────────────────
//  CRUD Questions
// ─────────────────────────────────────────────────────────────

// GET /service-questions — Liste toutes les questions (admin)
router.get("/", authenticate, requireAdmin, async (_req: Request, res: Response) => {
  try {
    const questions = await prisma.serviceQuestion.findMany({
      include: {
        service: {
          select: { id: true, slug: true, title_fr: true, title_en: true }
        }
      },
      orderBy: [{ serviceId: "asc" }, { order: "asc" }],
    });

    res.json(questions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// GET /service-questions/service/:serviceId — Questions d'un service spécifique
router.get("/service/:serviceId", authenticate, requireAdmin, async (req: Request, res: Response) => {
  const serviceId = Number(req.params.serviceId);

  try {
    const questions = await prisma.serviceQuestion.findMany({
      where: { serviceId },
      orderBy: { order: "asc" },
    });

    res.json(questions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// GET /service-questions/:id — Détail d'une question
router.get("/:id", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const question = await prisma.serviceQuestion.findUnique({
      where: { id: Number(req.params.id) },
      include: { service: true },
    });

    if (!question) {
      return res.status(404).json({ error: "Question introuvable." });
    }

    res.json(question);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur." });
  }
});

// POST /service-questions — Créer une nouvelle question
router.post("/", authenticate, requireAdmin, validateQuestionInput, async (req: Request, res: Response) => {
  const {
    serviceId,
    label_fr,
    label_en,
    field_type = "text",
    options_fr,
    options_en,
    required = false,
    active = true,
    order,
  } = req.body;

  if (!serviceId) {
    return res.status(400).json({ error: "serviceId est obligatoire." });
  }

  try {
    // Vérifier que le service existe
    const serviceExists = await prisma.service.findUnique({
      where: { id: Number(serviceId) },
    });

    if (!serviceExists) {
      return res.status(404).json({ error: "Service introuvable." });
    }

    // Calculer l'ordre suivant si non fourni
    const maxOrder = await prisma.serviceQuestion.aggregate({
      where: { serviceId: Number(serviceId) },
      _max: { order: true },
    });

    const nextOrder = order !== undefined ? Number(order) : (maxOrder._max.order ?? 0) + 1;

    const question = await prisma.serviceQuestion.create({
      data: {
        serviceId: Number(serviceId),
        label_fr: label_fr.trim(),
        label_en: label_en.trim(),
        field_type,
        options_fr: options_fr
          ? (typeof options_fr === "string" ? options_fr : JSON.stringify(options_fr))
          : null,
        options_en: options_en
          ? (typeof options_en === "string" ? options_en : JSON.stringify(options_en))
          : null,
        required: Boolean(required),
        active: Boolean(active),
        order: nextOrder,
      },
    });

    res.status(201).json(question);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: "Erreur lors de la création de la question." });
  }
});

// PUT /service-questions/:id — Modifier une question
router.put("/:id", authenticate, requireAdmin, validateQuestionInput, async (req: Request, res: Response) => {
  const { id } = req.params;
  const {
    label_fr,
    label_en,
    field_type,
    options_fr,
    options_en,
    required,
    active,
    order,
  } = req.body;

  try {
    const question = await prisma.serviceQuestion.update({
      where: { id: Number(id) },
      data: {
        label_fr: label_fr?.trim(),
        label_en: label_en?.trim(),
        field_type,
        options_fr: options_fr !== undefined
          ? (typeof options_fr === "string" ? options_fr : JSON.stringify(options_fr))
          : undefined,
        options_en: options_en !== undefined
          ? (typeof options_en === "string" ? options_en : JSON.stringify(options_en))
          : undefined,
        required: required !== undefined ? Boolean(required) : undefined,
        active: active !== undefined ? Boolean(active) : undefined,
        order: order !== undefined ? Number(order) : undefined,
      },
    });

    res.json(question);
  } catch (err: any) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Question introuvable." });
    }
    console.error(err);
    res.status(500).json({ error: "Erreur lors de la mise à jour." });
  }
});

// DELETE /service-questions/:id — Supprimer une question
router.delete("/:id", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    await prisma.serviceQuestion.delete({
      where: { id: Number(req.params.id) },
    });

    res.json({ ok: true, message: "Question supprimée avec succès." });
  } catch (err: any) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Question introuvable." });
    }
    res.status(500).json({ error: "Erreur lors de la suppression." });
  }
});

// PUT /service-questions/reorder — Réordonner plusieurs questions
router.put("/reorder", authenticate, requireAdmin, async (req: Request, res: Response) => {
  const { order } = req.body; // [{ id: 1, order: 0 }, { id: 2, order: 1 }, ...]

  if (!Array.isArray(order)) {
    return res.status(400).json({ error: "Le champ 'order' doit être un tableau." });
  }

  try {
    await Promise.all(
      order.map(({ id, order: newOrder }) =>
        prisma.serviceQuestion.update({
          where: { id: Number(id) },
          data: { order: Number(newOrder) },
        })
      )
    );

    res.json({ ok: true, message: "Ordre mis à jour." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur lors du réordonnancement." });
  }
});

export default router;