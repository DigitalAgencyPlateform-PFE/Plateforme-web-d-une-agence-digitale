// ============================================================
//  Nova Digital — routes/quotes.ts
//  Validation côté serveur complète — miroir du frontend
// ============================================================

import { Router, Request, Response } from "express";
import { body, param, validationResult } from "express-validator";
import { prisma }          from "../utils/prisma";
import { authenticate, requireAdmin } from "../middleware/auth";
import { generateQuotePdf } from "../services/pdf.service";
import { sendMail }        from "../services/mail.service";

const router = Router();

// ─────────────────────────────────────────────────────────────
//  Helper validation
// ─────────────────────────────────────────────────────────────
const checkValidation = (req: Request, res: Response): boolean => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ errors: errors.array() });
    return false;
  }
  return true;
};

// ─────────────────────────────────────────────────────────────
//  Validateurs — miroir exact des FORM_RULES du frontend
// ─────────────────────────────────────────────────────────────

/**
 * full_name : requis, pas de chiffres, 2–160 chars
 */
const fullNameValidator = body("full_name")
  .trim()
  .notEmpty()
  .withMessage("Le nom complet est requis.")
  .isLength({ min: 2 })
  .withMessage("Minimum 2 caractères.")
  .isLength({ max: 160 })
  .withMessage("Trop long (max 160 caractères).")
  .custom((v: string) => {
    if (/\d/.test(v))
      throw new Error("Le nom ne doit pas contenir de chiffres.");
    return true;
  });

/**
 * email : requis, format valide, max 254 chars (RFC 5321)
 */
const emailValidator = body("email")
  .trim()
  .notEmpty()
  .withMessage("L'email est requis.")
  .isEmail()
  .withMessage("Email invalide.")
  .isLength({ max: 254 })
  .withMessage("Email trop long.")
  .normalizeEmail();

/**
 * phone : optionnel, pas de lettres, format [\d\s+\-().]{6,20}
 */
const phoneValidator = body("phone")
  .optional({ checkFalsy: true })
  .trim()
  .custom((v: string) => {
    if (!v) return true;
    if (/[a-zA-Z]/.test(v))
      throw new Error("Le téléphone ne doit pas contenir de lettres.");
    if (!/^[\d\s+\-().]{6,20}$/.test(v))
      throw new Error("Numéro invalide (6–20 chiffres).");
    return true;
  });

/**
 * company : optionnel, max 150 chars
 */
const companyValidator = body("company")
  .optional({ checkFalsy: true })
  .trim()
  .isLength({ max: 150 })
  .withMessage("Trop long (max 150 caractères).");

/**
 * service_ids : tableau non vide d'entiers positifs
 */
const serviceIdsValidator = body("service_ids")
  .isArray({ min: 1 })
  .withMessage("Au moins un service doit être sélectionné.")
  .custom((arr: any[]) => {
    if (!arr.every((x) => Number.isInteger(Number(x)) && Number(x) > 0))
      throw new Error("Identifiants de services invalides.");
    return true;
  });

/**
 * budget : optionnel, nombre positif, max 10 000 000
 */
const budgetValidator = body("budget")
  .optional({ checkFalsy: true })
  .custom((v: any) => {
    if (v === "" || v === null || v === undefined) return true;
    const n = Number(v);
    if (isNaN(n) || n < 0)     throw new Error("Budget invalide (nombre positif).");
    if (n > 10_000_000)         throw new Error("Budget trop élevé.");
    return true;
  });

/**
 * deadline : optionnel, max 100 chars
 */
const deadlineValidator = body("deadline")
  .optional({ checkFalsy: true })
  .trim()
  .isLength({ max: 100 })
  .withMessage("Trop long (max 100 caractères).");

/**
 * message : optionnel, max 2000 chars
 */
const messageValidator = body("message")
  .optional({ checkFalsy: true })
  .trim()
  .isLength({ max: 2000 })
  .withMessage("Max 2000 caractères.");

/**
 * service_details : optionnel, doit être un objet si fourni
 */
const serviceDetailsValidator = body("service_details")
  .optional()
  .custom((v: any) => {
    if (v === null || v === undefined) return true;
    if (typeof v !== "object" || Array.isArray(v))
      throw new Error("Format de service_details invalide.");
    return true;
  });

// Tableau complet pour la route POST /quotes
const quoteValidators = [
  fullNameValidator,
  emailValidator,
  phoneValidator,
  companyValidator,
  serviceIdsValidator,
  budgetValidator,
  deadlineValidator,
  messageValidator,
  serviceDetailsValidator,
];

// ─────────────────────────────────────────────────────────────
//  PUBLIC
// ─────────────────────────────────────────────────────────────

// POST /quotes — soumettre une demande de devis
router.post("/", quoteValidators, async (req: Request, res: Response) => {
  if (!checkValidation(req, res)) return;

  const {
    full_name, email, phone, company,
    service_ids, budget, deadline, message,
    service_details,
  } = req.body;

  try {
    // Récupérer les services sélectionnés (actifs uniquement)
    const services = await prisma.service.findMany({
      where: { id: { in: service_ids.map((x: any) => Number(x)) }, active: true },
    });

    if (services.length === 0) {
      res.status(400).json({ error: "Aucun service valide sélectionné." });
      return;
    }

    const total = services.reduce((sum, s) => sum + Number(s.base_price), 0);
    const detailsJson = service_details ? JSON.stringify(service_details) : null;

    const quote = await prisma.quote.create({
      data: {
        full_name,
        email,
        phone:           phone   || null,
        company:         company || null,
        service_ids:     JSON.stringify(service_ids),
        service_details: detailsJson,
        budget:          budget ? Number(budget) : null,
        deadline:        deadline || null,
        message:         message  || null,
        total_price:     total,
        status:          "new",
      },
    });

    // Construire le bloc de détails pour le PDF
    const serviceDetailsForPdf = services.map((s) => {
      const answers: Record<string, any> = service_details?.[s.id] || {};
      const lines = Object.entries(answers)
        .filter(([, v]) => v !== "" && v !== null && !(Array.isArray(v) && (v as any[]).length === 0))
        .map(([key, val]) => ({
          question: key,
          answer: Array.isArray(val) ? (val as any[]).join(", ") : String(val),
        }));
      return { title: s.title_fr, price: Number(s.base_price), details: lines };
    });

    // Générer PDF
    const pdf = await generateQuotePdf({
      id:       quote.id,
      full_name,
      email,
      phone:    phone    || "",
      company:  company  || "",
      services: serviceDetailsForPdf,
      total,
      budget:   budget   ? Number(budget) : undefined,
      deadline: deadline || "",
      message:  message  || "",
      date:     new Date(),
    });

    // Email client avec PDF
    await sendMail(
      email,
      `Votre devis Nova Digital #${quote.id}`,
      `<h2>Bonjour ${full_name},</h2>
       <p>Merci pour votre demande de devis. Veuillez trouver votre devis estimatif en pièce jointe.</p>
       <p>Notre équipe l'étudiera et reviendra vers vous dans les plus brefs délais.</p>
       <p><em>L'équipe Nova Digital</em></p>`,
      [{ filename: `devis-${quote.id}.pdf`, content: pdf }]
    );

    // Email admin
    await sendMail(
      process.env.ADMIN_EMAIL || "admin@novadigital.tn",
      `🆕 Nouvelle demande de devis #${quote.id}`,
      `<p>Nouvelle demande de <b>${full_name}</b> (${email})</p>
       <p>Services : ${services.map((s) => s.title_fr).join(", ")}</p>
       <p>Total estimé : ${total.toFixed(2)} TND</p>`
    );

    res.json({ ok: true, quote_id: quote.id, total });

  } catch (err) {
    console.error("[Quotes] create error:", err);
    res.status(500).json({ error: "Erreur serveur lors de la création du devis." });
  }
});

// ─────────────────────────────────────────────────────────────
//  ADMIN
// ─────────────────────────────────────────────────────────────

// GET /quotes — liste tous les devis
router.get("/", authenticate, requireAdmin, async (_req: Request, res: Response) => {
  try {
    const quotes = await prisma.quote.findMany({ orderBy: { created_at: "desc" } });
    res.json(quotes);
  } catch (err) {
    console.error("[Quotes] list error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// GET /quotes/:id — détail complet
router.get(
  "/:id",
  authenticate, requireAdmin,
  [param("id").isInt({ min: 1 }).withMessage("ID invalide")],
  async (req: Request, res: Response) => {
    if (!checkValidation(req, res)) return;
    try {
      const quote = await prisma.quote.findUnique({ where: { id: Number(req.params.id) } });
      if (!quote) { res.status(404).json({ error: "Devis non trouvé." }); return; }
      res.json(quote);
    } catch (err) {
      console.error("[Quotes] get error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// PUT /quotes/:id/status — confirmer ou refuser un devis
router.put(
  "/:id/status",
  authenticate, requireAdmin,
  [
    param("id").isInt({ min: 1 }).withMessage("ID invalide"),
    body("status")
      .isIn(["confirmed", "refused", "new", "in_progress"])
      .withMessage("Statut invalide."),
  ],
  async (req: Request, res: Response) => {
    if (!checkValidation(req, res)) return;

    const { status } = req.body;
    try {
      const quote = await prisma.quote.update({
        where: { id: Number(req.params.id) },
        data:  { status },
      });

      if (status === "confirmed") {
        await sendMail(
          quote.email,
          `✅ Votre devis Nova Digital #${quote.id} est confirmé`,
          `<h2>Bonjour ${quote.full_name},</h2>
           <p>Votre devis <b>#${quote.id}</b> a été <b>confirmé</b> par notre équipe.</p>
           <p>Nous vous contacterons très prochainement pour discuter des prochaines étapes.</p>
           <p><em>L'équipe Nova Digital</em></p>`
        );
      } else if (status === "refused") {
        await sendMail(
          quote.email,
          `❌ Votre devis Nova Digital #${quote.id}`,
          `<h2>Bonjour ${quote.full_name},</h2>
           <p>Nous ne sommes pas en mesure de donner suite à votre demande de devis <b>#${quote.id}</b> en ce moment.</p>
           <p>N'hésitez pas à nous recontacter pour toute autre demande.</p>
           <p><em>L'équipe Nova Digital</em></p>`
        );
      }

      res.json(quote);
    } catch (err: any) {
      if (err?.code === "P2025") { res.status(404).json({ error: "Devis non trouvé." }); return; }
      console.error("[Quotes] status update error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// DELETE /quotes/:id — supprimer un devis
router.delete(
  "/:id",
  authenticate, requireAdmin,
  [param("id").isInt({ min: 1 }).withMessage("ID invalide")],
  async (req: Request, res: Response) => {
    if (!checkValidation(req, res)) return;
    try {
      await prisma.quote.delete({ where: { id: Number(req.params.id) } });
      res.json({ ok: true, message: "Devis supprimé avec succès." });
    } catch (err: any) {
      if (err?.code === "P2025") { res.status(404).json({ error: "Devis non trouvé." }); return; }
      console.error("[Quotes] delete error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

export default router;