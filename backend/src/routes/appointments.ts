import { Router, Request, Response } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireAdmin } from "../middleware/auth";
import { sendMail } from "../services/mail.service";

const router = Router();

// ── Validation helpers ────────────────────────────────────────────────────────

/** Returns an error message or null if valid */
function validateFullName(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim())
    return "Le nom est obligatoire.";
  const v = value.trim();
  if (v.length < 2) return "Le nom doit comporter au moins 2 caractères.";
  if (v.length > 160) return "Le nom ne peut pas dépasser 160 caractères.";
  // Only letters (including accented), spaces, hyphens, apostrophes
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

function validatePhone(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null; // optional
  if (typeof value !== "string") return "Numéro de téléphone invalide.";
  const v = value.trim();
  if (!v) return null;
  if (!/^[+\d\s\-().]{6,40}$/.test(v))
    return "Numéro de téléphone invalide (ex: +216 12 345 678).";
  return null;
}

function validateSubject(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null; // optional on creation
  if (typeof value !== "string") return "Sujet invalide.";
  const v = value.trim();
  if (!v) return null;
  if (v.length < 3) return "Le sujet doit comporter au moins 3 caractères.";
  if (v.length > 220) return "Le sujet ne peut pas dépasser 220 caractères.";
  if (/^\d+$/.test(v))
    return "Le sujet doit contenir du texte, pas uniquement des chiffres.";
  return null;
}

function validateDateTime(value: unknown): { dt: Date } | { error: string } {
  if (!value) return { error: "La date et l'heure sont obligatoires." };
  const dt = new Date(value as string);
  if (isNaN(dt.getTime())) return { error: "Format de date/heure invalide." };
  if (dt <= new Date())
    return { error: "Le rendez-vous doit être dans le futur." };
  return { dt };
}

function validateNotes(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return "Notes invalides.";
  if (value.length > 2000) return "Les notes ne peuvent pas dépasser 2000 caractères.";
  return null;
}

// ── PUBLIC ────────────────────────────────────────────────────────────────────

// POST /appointments — prendre un rendez-vous (PBI 6)
router.post("/", async (req: Request, res: Response) => {
  try {
    const { full_name, email, phone, subject, date_time, notes } = req.body;

    // Collect all validation errors at once
    const errors: Record<string, string> = {};

    const nameErr = validateFullName(full_name);
    if (nameErr) errors.full_name = nameErr;

    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;

    const phoneErr = validatePhone(phone);
    if (phoneErr) errors.phone = phoneErr;

    const subjectErr = validateSubject(subject);
    if (subjectErr) errors.subject = subjectErr;

    const dtResult = validateDateTime(date_time);
    if ("error" in dtResult) errors.date_time = dtResult.error;

    const notesErr = validateNotes(notes);
    if (notesErr) errors.notes = notesErr;

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: "Données invalides.", fields: errors });
    }

    const dt = (dtResult as { dt: Date }).dt;

    const appt = await prisma.appointment.create({
      data: {
        full_name: (full_name as string).trim(),
        email: (email as string).trim().toLowerCase(),
        phone: phone ? (phone as string).trim() : null,
        subject: subject ? (subject as string).trim() : null,
        date_time: dt,
        notes: notes ? (notes as string).trim() : null,
        status: "pending",
      },
    });

    // Email client — confirmation de réception (PBI 7)
    await sendMail(
      appt.email,
      `📅 Votre demande de rendez-vous Nova Digital`,
      `<h2>Bonjour ${appt.full_name},</h2>
       <p>Votre demande de rendez-vous pour le <b>${dt.toLocaleString("fr-FR")}</b> a bien été reçue.</p>
       <p>Elle est actuellement <b>en attente de confirmation</b> par notre équipe.</p>
       <p>Vous recevrez un email de confirmation dès que votre RDV sera traité.</p>
       <p><em>L'équipe Nova Digital</em></p>`
    );

    // Email admin
    await sendMail(
      process.env.ADMIN_EMAIL || "admin@novadigital.tn",
      `🆕 Nouveau RDV demandé`,
      `<p><b>${appt.full_name}</b> (${appt.email}) — ${dt.toLocaleString("fr-FR")}</p>
       <p>Sujet : ${appt.subject || "Non précisé"}</p>
       <p>Téléphone : ${appt.phone || "Non précisé"}</p>`
    );

    return res.json({ ok: true, id: appt.id });
  } catch (err) {
    console.error("[POST /appointments]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// ── ADMIN ─────────────────────────────────────────────────────────────────────

// GET /appointments — liste tous les RDV (PBI 23)
router.get("/", authenticate, requireAdmin, async (_req: Request, res: Response) => {
  try {
    const appointments = await prisma.appointment.findMany({
      orderBy: { date_time: "desc" },
    });
    return res.json(appointments);
  } catch (err) {
    console.error("[GET /appointments]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// GET /appointments/:id — détail d'un RDV
router.get("/:id", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID invalide." });

    const a = await prisma.appointment.findUnique({ where: { id } });
    if (!a) return res.status(404).json({ error: "Rendez-vous non trouvé." });

    return res.json(a);
  } catch (err) {
    console.error("[GET /appointments/:id]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// PUT /appointments/:id/status — confirmer ou refuser un RDV (PBI 33, PBI 36)
router.put("/:id/status", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID invalide." });

    const { status } = req.body;

    if (!["confirmed", "refused", "pending"].includes(status)) {
      return res.status(400).json({
        error: "Statut invalide. Valeurs acceptées : confirmed, refused, pending.",
      });
    }

    const a = await prisma.appointment.update({
      where: { id },
      data: { status },
    });

    // Email automatique selon l'action (PBI 36)
    if (status === "confirmed") {
      await sendMail(
        a.email,
        `✅ Votre rendez-vous Nova Digital est confirmé`,
        `<h2>Bonjour ${a.full_name},</h2>
         <p>Votre rendez-vous du <b>${a.date_time.toLocaleString("fr-FR")}</b> est <b>confirmé</b>.</p>
         <p>Nous sommes impatients de vous rencontrer. En cas d'empêchement, merci de nous prévenir à l'avance.</p>
         <p><em>L'équipe Nova Digital</em></p>`
      );
    } else if (status === "refused") {
      await sendMail(
        a.email,
        `❌ Votre rendez-vous Nova Digital`,
        `<h2>Bonjour ${a.full_name},</h2>
         <p>Nous sommes désolés de vous informer que nous ne pouvons pas confirmer votre rendez-vous du <b>${a.date_time.toLocaleString("fr-FR")}</b>.</p>
         <p>N'hésitez pas à soumettre une nouvelle demande à une autre date.</p>
         <p><em>L'équipe Nova Digital</em></p>`
      );
    }

    return res.json(a);
  } catch (err) {
    console.error("[PUT /appointments/:id/status]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

// DELETE /appointments/:id — supprimer un RDV (PBI 35)
router.delete("/:id", authenticate, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "ID invalide." });

    await prisma.appointment.delete({ where: { id } });
    return res.json({ ok: true, message: "Rendez-vous supprimé avec succès." });
  } catch (err) {
    console.error("[DELETE /appointments/:id]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

export default router;