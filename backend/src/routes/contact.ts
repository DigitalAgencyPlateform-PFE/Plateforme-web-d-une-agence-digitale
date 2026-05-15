import { Router, Request, Response } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireAdmin } from "../middleware/auth";
import { sendMail } from "../services/mail.service";

const router = Router();

// ── Validation helpers ────────────────────────────────────────────────────────

function validateFullName(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim())
    return "Le nom est obligatoire.";
  const v = value.trim();
  if (v.length < 2) return "Le nom doit comporter au moins 2 caractères.";
  if (v.length > 160) return "Le nom ne peut pas dépasser 160 caractères.";
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/.test(v))
    return "Le nom ne doit contenir que des lettres, espaces, tirets ou apostrophes.";
  return null;
}

function validateEmail(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim())
    return "L'adresse email est obligatoire.";
  const v = value.trim();
  if (v.length > 180) return "Email trop long (max 180 caractères).";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
    return "Adresse email invalide.";
  return null;
}

function validateSubject(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null; // optional
  if (typeof value !== "string") return "Sujet invalide.";
  const v = value.trim();
  if (!v) return null;
  if (v.length < 3) return "Le sujet doit comporter au moins 3 caractères.";
  if (v.length > 220) return "Le sujet ne peut pas dépasser 220 caractères.";
  if (/^\d+$/.test(v))
    return "Le sujet ne peut pas être uniquement des chiffres.";
  return null;
}

function validateMessage(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim())
    return "Le message est obligatoire.";
  const v = value.trim();
  if (v.length < 10) return "Le message doit comporter au moins 10 caractères.";
  if (v.length > 5000) return "Le message ne peut pas dépasser 5000 caractères.";
  return null;
}

// ── PUBLIC ────────────────────────────────────────────────────────────────────

// POST /contact — envoyer un message (PBI 8)
router.post("/", async (req: Request, res: Response) => {
  try {
    const { full_name, email, subject, message } = req.body;

    // Collect all validation errors at once
    const errors: Record<string, string> = {};

    const nameErr = validateFullName(full_name);
    if (nameErr) errors.full_name = nameErr;

    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;

    const subjectErr = validateSubject(subject);
    if (subjectErr) errors.subject = subjectErr;

    const messageErr = validateMessage(message);
    if (messageErr) errors.message = messageErr;

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: "Données invalides.", fields: errors });
    }

    const m = await prisma.contactMessage.create({
      data: {
        full_name: (full_name as string).trim(),
        email: (email as string).trim().toLowerCase(),
        subject: subject ? (subject as string).trim() : null,
        message: (message as string).trim(),
      },
    });

    // Email admin
    await sendMail(
      process.env.ADMIN_EMAIL || "admin@novadigital.tn",
      `📩 Nouveau message : ${m.subject || "Sans objet"}`,
      `<p><b>De :</b> ${m.full_name} (${m.email})</p>
       <p><b>Objet :</b> ${m.subject || "Non précisé"}</p>
       <hr/>
       <p>${m.message.replace(/\n/g, "<br/>")}</p>`
    );

    return res.json({ ok: true, id: m.id });
  } catch (err) {
    console.error("[POST /contact]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// ── ADMIN ─────────────────────────────────────────────────────────────────────

// GET /contact — liste tous les messages (PBI 24)
router.get("/", authenticate, requireAdmin, async (_req: Request, res: Response) => {
  try {
    const messages = await prisma.contactMessage.findMany({
      orderBy: { created_at: "desc" },
    });
    return res.json(messages);
  } catch (err) {
    console.error("[GET /contact]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// GET /contact/:id — détail d'un message
router.get("/:id", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID invalide." });

    const m = await prisma.contactMessage.findUnique({ where: { id } });
    if (!m) return res.status(404).json({ error: "Message non trouvé." });

    // Marquer comme lu automatiquement
    if (!m.read_flag) {
      await prisma.contactMessage.update({ where: { id: m.id }, data: { read_flag: true } });
    }

    return res.json({ ...m, read_flag: true });
  } catch (err) {
    console.error("[GET /contact/:id]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// PUT /contact/:id/read — marquer comme lu/non lu
router.put("/:id/read", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID invalide." });

    const { read_flag } = req.body;
    const m = await prisma.contactMessage.update({
      where: { id },
      data: { read_flag: read_flag !== undefined ? Boolean(read_flag) : true },
    });

    return res.json(m);
  } catch (err) {
    console.error("[PUT /contact/:id/read]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// DELETE /contact/:id — supprimer un message (PBI 34, PBI 35)
router.delete("/:id", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID invalide." });

    await prisma.contactMessage.delete({ where: { id } });
    return res.json({ ok: true, message: "Message supprimé avec succès." });
  } catch (err) {
    console.error("[DELETE /contact/:id]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

export default router;