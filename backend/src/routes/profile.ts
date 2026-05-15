// =====================================================
// Nova Digital — Backend : routes/profile.ts
// Version corrigée et améliorée
// =====================================================

import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import sharp from "sharp";
import path from "path";
import fs from "fs";
import { body, validationResult } from "express-validator";
import bcrypt from "bcryptjs";
import { prisma } from "../utils/prisma";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = Router();

// ─────────────────────────────────────────────────────
// UPLOAD CONFIG
// ─────────────────────────────────────────────────────
const AVATAR_DIR = path.join(process.cwd(), "uploads", "avatars");
if (!fs.existsSync(AVATAR_DIR)) fs.mkdirSync(AVATAR_DIR, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Format non supporté. Utilisez JPEG, PNG ou WebP."));
    }
  },
  limits: { fileSize: 3 * 1024 * 1024 },
});

// ─────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────
const deleteOldAvatar = (photoUrl: string | null): void => {
  if (!photoUrl || photoUrl.startsWith("http")) return;
  const filename = path.basename(photoUrl);
  const filePath = path.join(AVATAR_DIR, filename);
  if (fs.existsSync(filePath)) {
    try { fs.unlinkSync(filePath); } catch (e) {
      console.warn("[Avatar] Impossible de supprimer l'ancien fichier:", e);
    }
  }
};

const handleValidation = (req: Request, res: Response): boolean => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ errors: errors.array() });
    return true;
  }
  return false;
};

// ─────────────────────────────────────────────────────
// GET /api/profile/me
// ─────────────────────────────────────────────────────
router.get("/me", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        photo_url: true,
        role: true,
        theme: true,
        created_at: true,
      },
    });
    if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });
    res.json(user);
  } catch (err) {
    console.error("[Profile] GET /me:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─────────────────────────────────────────────────────
// PUT /api/profile/info
// ─────────────────────────────────────────────────────
router.put(
  "/info",
  authenticate,
  [
    body("name").trim().notEmpty().isLength({ min: 2, max: 120 }),
    body("email").trim().isEmail().normalizeEmail().isLength({ max: 180 }),
    body("phone").optional({ checkFalsy: true }).trim()
      .matches(/^[+\d\s\-().]{0,40}$/),
  ],
  async (req: AuthRequest, res: Response) => {
    if (handleValidation(req, res)) return;
    const { name, email, phone } = req.body;
    try {
      if (email) {
        const existing = await prisma.user.findFirst({
          where: { email, NOT: { id: req.user!.id } },
        });
        if (existing) {
          return res.status(409).json({ error: "Cet email est déjà utilisé." });
        }
      }
      const updated = await prisma.user.update({
        where: { id: req.user!.id },
        data: { name, email: email || undefined, phone: phone || null },
        select: {
          id: true, name: true, email: true, phone: true,
          photo_url: true, role: true, theme: true,
        },
      });
      res.json({ message: "Profil mis à jour.", user: updated });
    } catch (err) {
      console.error("[Profile] PUT /info:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────────────
// PUT /api/profile/password
// ─────────────────────────────────────────────────────
router.put(
  "/password",
  authenticate,
  [
    body("current_password").notEmpty(),
    body("new_password")
      .isLength({ min: 8 })
      .matches(/[A-Z]/)
      .matches(/[a-z]/)
      .matches(/\d/)
      .matches(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/),
    body("confirm_password").custom((val, { req }) => {
      if (val !== req.body.new_password)
        throw new Error("Les mots de passe ne correspondent pas");
      return true;
    }),
  ],
  async (req: AuthRequest, res: Response) => {
    if (handleValidation(req, res)) return;
    const { current_password, new_password } = req.body;
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { password_hash: true },
      });
      if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });

      const isValid = await bcrypt.compare(current_password, user.password_hash);
      if (!isValid) {
        return res.status(401).json({ error: "Mot de passe actuel incorrect." });
      }

      const isSame = await bcrypt.compare(new_password, user.password_hash);
      if (isSame) {
        return res.status(400).json({ error: "Le nouveau mot de passe doit être différent." });
      }

      const newHash = await bcrypt.hash(new_password, 12);
      await prisma.user.update({
        where: { id: req.user!.id },
        data: { password_hash: newHash },
      });
      res.json({ message: "Mot de passe modifié avec succès." });
    } catch (err) {
      console.error("[Profile] PUT /password:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────────────
// POST /api/profile/avatar
// FIX : retourne l'URL complète du chemin relatif
// ─────────────────────────────────────────────────────
router.post(
  "/avatar",
  authenticate,
  (req: Request, res: Response, next: NextFunction) => {
    upload.single("avatar")(req, res, (err: any) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({ error: "Image trop volumineuse (max 3 Mo)." });
        }
        return res.status(400).json({ error: err.message });
      }
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  },
  async (req: AuthRequest, res: Response) => {
    if (!req.file) return res.status(400).json({ error: "Aucune image fournie." });

    try {
      // Récupère l'ancienne photo pour la supprimer
      const currentUser = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { photo_url: true },
      });

      const filename   = `avatar_${req.user!.id}_${Date.now()}.webp`;
      const outputPath = path.join(AVATAR_DIR, filename);

      // Redimensionne et convertit en WebP
      await sharp(req.file.buffer)
        .resize(256, 256, { fit: "cover", position: "centre" })
        .webp({ quality: 85 })
        .toFile(outputPath);

      // FIX : chemin relatif stocké en BDD (le frontend reconstruit l'URL)
      const photoUrl = `/uploads/avatars/${filename}`;

      // Supprime l'ancienne photo
      if (currentUser?.photo_url) {
        deleteOldAvatar(currentUser.photo_url);
      }

      const updated = await prisma.user.update({
        where: { id: req.user!.id },
        data: { photo_url: photoUrl },
        select: { id: true, name: true, photo_url: true },
      });

      res.json({
        message: "Photo mise à jour.",
        photo_url: updated.photo_url, // ex: "/uploads/avatars/avatar_1_xxx.webp"
      });
    } catch (err) {
      console.error("[Profile] POST /avatar:", err);
      res.status(500).json({ error: "Erreur lors du traitement de l'image." });
    }
  }
);

// ─────────────────────────────────────────────────────
// DELETE /api/profile/avatar
// ─────────────────────────────────────────────────────
router.delete("/avatar", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { photo_url: true },
    });
    if (!user) return res.status(404).json({ error: "Utilisateur introuvable" });

    if (user.photo_url) deleteOldAvatar(user.photo_url);

    await prisma.user.update({
      where: { id: req.user!.id },
      data: { photo_url: null },
    });
    res.json({ message: "Photo supprimée.", photo_url: null });
  } catch (err) {
    console.error("[Profile] DELETE /avatar:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─────────────────────────────────────────────────────
// PUT /api/profile/theme
// ─────────────────────────────────────────────────────
router.put(
  "/theme",
  authenticate,
  [body("theme").isIn(["light", "dark"])],
  async (req: AuthRequest, res: Response) => {
    if (handleValidation(req, res)) return;
    const { theme } = req.body;
    try {
      await prisma.user.update({
        where: { id: req.user!.id },
        data: { theme },
      });
      res.json({ message: "Thème sauvegardé.", theme });
    } catch (err) {
      console.error("[Profile] PUT /theme:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

export default router;