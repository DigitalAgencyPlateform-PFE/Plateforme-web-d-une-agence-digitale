// ============================================================
//  Nova Digital — routes/newsletter.ts
//  Abonnement public + gestion admin + envoi de campagne
// ============================================================

import { Router, Request, Response } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireAdmin } from "../middleware/auth";
import { sendMail } from "../services/mail.service";

const router = Router();

// ─── PUBLIC ───────────────────────────────────────────────────────────────────

// POST /newsletter — s'abonner
router.post("/", async (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email requis." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Adresse email invalide." });
  }

  try {
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });

    if (existing && existing.active) {
      return res.status(409).json({ error: "Cette adresse est déjà abonnée." });
    }

    const sub = await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { active: true },
      create: { email, active: true },
    });

    // Email de confirmation au nouvel abonné
    await sendMail(
      email,
      "✅ Bienvenue dans la newsletter Nova Digital",
      `<div style="font-family:sans-serif;max-width:520px;margin:auto">
        <h2 style="color:#1a1a1a">Vous êtes abonné(e) ! 🎉</h2>
        <p>Merci de rejoindre la newsletter <b>Nova Digital</b>.</p>
        <p>Vous recevrez nos dernières actualités, offres et conseils directement dans votre boîte mail.</p>
        <p style="margin-top:32px;color:#888;font-size:12px">
          Pour vous désabonner, répondez à cet email avec "DÉSABONNER".
        </p>
      </div>`
    ).catch(() => {}); // Ne pas bloquer si l'email échoue

    res.json({ ok: true, id: sub.id });
  } catch {
    res.status(400).json({ error: "Inscription impossible. Veuillez réessayer." });
  }
});

// POST /newsletter/unsubscribe — se désabonner (lien dans les emails)
router.post("/unsubscribe", async (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email requis." });

  try {
    await prisma.newsletterSubscriber.update({
      where: { email },
      data: { active: false },
    });
    res.json({ ok: true, message: "Vous avez été désabonné(e) avec succès." });
  } catch {
    res.status(404).json({ error: "Abonné introuvable." });
  }
});

// ─── ADMIN ────────────────────────────────────────────────────────────────────

// GET /newsletter — liste tous les abonnés
router.get("/", authenticate, requireAdmin, async (_req: Request, res: Response) => {
  const subscribers = await prisma.newsletterSubscriber.findMany({
    orderBy: { created_at: "desc" },
  });
  res.json(subscribers);
});

// GET /newsletter/stats — statistiques rapides
router.get("/stats", authenticate, requireAdmin, async (_req: Request, res: Response) => {
  const [total, active, inactive] = await Promise.all([
    prisma.newsletterSubscriber.count(),
    prisma.newsletterSubscriber.count({ where: { active: true } }),
    prisma.newsletterSubscriber.count({ where: { active: false } }),
  ]);
  res.json({ total, active, inactive });
});

// PATCH /newsletter/:id/toggle — activer / désactiver un abonné
router.patch("/:id/toggle", authenticate, requireAdmin, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const current = await prisma.newsletterSubscriber.findUnique({ where: { id } });
  if (!current) return res.status(404).json({ error: "Abonné introuvable." });

  const updated = await prisma.newsletterSubscriber.update({
    where: { id },
    data: { active: !current.active },
  });
  res.json(updated);
});

// DELETE /newsletter/:id — supprimer un abonné
router.delete("/:id", authenticate, requireAdmin, async (req: Request, res: Response) => {
  await prisma.newsletterSubscriber.delete({ where: { id: Number(req.params.id) } });
  res.json({ ok: true, message: "Abonné supprimé." });
});

// POST /newsletter/campaign — envoyer une campagne à tous les abonnés actifs
router.post("/campaign", authenticate, requireAdmin, async (req: Request, res: Response) => {
  const { subject, content } = req.body;

  if (!subject || !content) {
    return res.status(400).json({ error: "Objet et contenu sont obligatoires." });
  }

  const subscribers = await prisma.newsletterSubscriber.findMany({
    where: { active: true },
    select: { email: true },
  });

  if (subscribers.length === 0) {
    return res.status(400).json({ error: "Aucun abonné actif à qui envoyer la campagne." });
  }

  const unsubscribeBase = process.env.APP_URL || "https://novadigital.tn";

  const htmlBody = `
    <div style="font-family:sans-serif;max-width:600px;margin:auto;color:#1a1a1a">
      ${content}
      <hr style="margin-top:40px;border:none;border-top:1px solid #eee"/>
      <p style="font-size:11px;color:#aaa;margin-top:16px;text-align:center">
        Vous recevez cet email car vous êtes abonné(e) à la newsletter Nova Digital.<br/>
        <a href="${unsubscribeBase}/unsubscribe" style="color:#aaa">Se désabonner</a>
      </p>
    </div>
  `;

  // Envoi en parallèle avec gestion d'erreurs individuelles
  const results = await Promise.allSettled(
    subscribers.map((s) => sendMail(s.email, subject, htmlBody))
  );

  const sent     = results.filter((r) => r.status === "fulfilled").length;
  const failed   = results.filter((r) => r.status === "rejected").length;

  res.json({
    ok: true,
    sent,
    failed,
    total: subscribers.length,
    message: `Campagne envoyée à ${sent} abonné(s).${failed > 0 ? ` ${failed} échec(s).` : ""}`,
  });
});

export default router;