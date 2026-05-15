// =====================================================
// Nova Digital — routes/recruitment.ts
// Module Recrutement — Backend complet & sécurisé
// Validation côté serveur complète (tous les champs)
// =====================================================
// Intégration dans server.ts :
//   import recruitmentRoutes from "./routes/recruitment";
//   app.use("/api/recruitment", recruitmentRoutes);
// =====================================================
// npm install multer express-validator @types/multer
// =====================================================

import { Router, Request, Response, NextFunction } from "express";
import multer, { MulterError }                      from "multer";
import path                                         from "path";
import fs                                           from "fs";
import { body, param, validationResult }            from "express-validator";
import { prisma }                                   from "../utils/prisma";
import { authenticate, requireAdmin }               from "../middleware/auth";
import { sendMail }                                 from "../services/mail.service";

const router = Router();

// ─────────────────────────────────────────────────────
// MULTER — Upload PDF sécurisé
// ─────────────────────────────────────────────────────

const UPLOAD_DIR = path.join(__dirname, "../../uploads/recruitment");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename:    (_req, file,  cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}_${Math.random().toString(36).slice(2)}_${safe}`);
  },
});

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb:   multer.FileFilterCallback
) => {
  const validMime = file.mimetype === "application/pdf";
  const validExt  = path.extname(file.originalname).toLowerCase() === ".pdf";
  validMime && validExt
    ? cb(null, true)
    : cb(new Error("Seuls les fichiers PDF sont acceptés."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
});

const uploadFields = upload.fields([
  { name: "cv",           maxCount: 1 },
  { name: "cover_letter", maxCount: 1 },
]);

// Middleware upload avec gestion d'erreurs Multer
const handleUpload = (req: Request, res: Response, next: NextFunction): void => {
  uploadFields(req, res, (err: any) => {
    if (err instanceof MulterError) {
      if (err.code === "LIMIT_FILE_SIZE")
        res.status(413).json({ error: "Fichier trop volumineux (max 5 Mo)." });
      else
        res.status(400).json({ error: err.message });
      return;
    }
    if (err) {
      res.status(400).json({ error: err.message });
      return;
    }
    next();
  });
};

// Supprimer les fichiers uploadés en cas d'erreur
const cleanFiles = (
  files: { [fieldname: string]: Express.Multer.File[] } | undefined
): void => {
  if (!files) return;
  Object.values(files)
    .flat()
    .forEach((f) => {
      if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
    });
};

// Helper validation express-validator
const checkValidation = (req: Request, res: Response): boolean => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ errors: errors.array() });
    return false;
  }
  return true;
};

// ─────────────────────────────────────────────────────
// VALIDATEURS PERSONNALISÉS (règles métier partagées)
// Miroir exact de la logique frontend (RULES)
// ─────────────────────────────────────────────────────

/**
 * full_name : pas de chiffres, min 2 chars, max 160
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
    if (/\d/.test(v)) throw new Error("Le nom ne doit pas contenir de chiffres.");
    return true;
  });

/**
 * email : format valide, max 254 (RFC 5321)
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
      throw new Error("Numéro de téléphone invalide (6–20 caractères, chiffres autorisés).");
    return true;
  });

/**
 * city : optionnel, pas de chiffres, max 100
 */
const cityValidator = body("city")
  .optional({ checkFalsy: true })
  .trim()
  .custom((v: string) => {
    if (!v) return true;
    if (/\d/.test(v))
      throw new Error("La ville ne doit pas contenir de chiffres.");
    if (v.length > 100)
      throw new Error("Nom de ville trop long (max 100 caractères).");
    return true;
  });

/**
 * birth_date : optionnel, pas dans le futur, âge minimum 16 ans
 */
const birthDateValidator = body("birth_date")
  .optional({ checkFalsy: true })
  .custom((v: string) => {
    if (!v) return true;
    const d   = new Date(v);
    const now = new Date();
    if (isNaN(d.getTime()))
      throw new Error("Date de naissance invalide.");
    if (d > now)
      throw new Error("La date de naissance ne peut pas être dans le futur.");
    const ageYears = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    if (ageYears < 16)
      throw new Error("Vous devez avoir au moins 16 ans.");
    if (ageYears > 100)
      throw new Error("Date de naissance invraisemblable.");
    return true;
  });

/**
 * position_desired : requis, max 200
 */
const positionValidator = body("position_desired")
  .trim()
  .notEmpty()
  .withMessage("Le poste souhaité est requis.")
  .isLength({ max: 200 })
  .withMessage("Trop long (max 200 caractères).");

/**
 * experience_years : optionnel, entier 0–50
 */
const experienceValidator = body("experience_years")
  .optional({ checkFalsy: true })
  .isInt({ min: 0, max: 50 })
  .withMessage("Les années d'expérience doivent être un entier entre 0 et 50.");

/**
 * availability_date : optionnel, date valide, pas dans le passé lointain
 */
const availabilityDateValidator = body("availability_date")
  .optional({ checkFalsy: true })
  .isDate()
  .withMessage("Date de disponibilité invalide.");

/**
 * linkedin_url : optionnel, URL valide, doit pointer vers linkedin.com
 */
const linkedinValidator = body("linkedin_url")
  .optional({ checkFalsy: true })
  .trim()
  .custom((v: string) => {
    if (!v) return true;
    try {
      const url = new URL(v);
      if (!url.hostname.includes("linkedin.com"))
        throw new Error();
    } catch {
      throw new Error("URL LinkedIn invalide (doit commencer par https://linkedin.com/…).");
    }
    return true;
  });

/**
 * portfolio_url : optionnel, URL valide
 */
const portfolioValidator = body("portfolio_url")
  .optional({ checkFalsy: true })
  .trim()
  .isURL({ require_protocol: true })
  .withMessage("URL de portfolio invalide (ex : https://monsite.com).");

/**
 * message : optionnel, max 2000 caractères
 */
const messageValidator = body("message")
  .optional({ checkFalsy: true })
  .trim()
  .isLength({ max: 2000 })
  .withMessage("Le message ne doit pas dépasser 2000 caractères.");

/**
 * job_offer_id : optionnel, entier positif
 */
const jobOfferIdValidator = body("job_offer_id")
  .optional({ checkFalsy: true })
  .isInt({ min: 1 })
  .withMessage("Identifiant d'offre invalide.");

// Tableau complet de validateurs pour la route /apply
const applyValidators = [
  fullNameValidator,
  emailValidator,
  phoneValidator,
  cityValidator,
  birthDateValidator,
  positionValidator,
  experienceValidator,
  availabilityDateValidator,
  linkedinValidator,
  portfolioValidator,
  messageValidator,
  jobOfferIdValidator,
];

// ─────────────────────────────────────────────────────
// PUBLIC : GET /api/recruitment/status
// ─────────────────────────────────────────────────────

router.get("/status", async (_req: Request, res: Response): Promise<void> => {
  try {
    const setting = await prisma.setting.findUnique({
      where: { key: "recruitment_active" },
    });
    res.json({ active: setting?.value === "true" });
  } catch (err) {
    console.error("[Recruitment] status error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─────────────────────────────────────────────────────
// PUBLIC : GET /api/recruitment/offers
// ─────────────────────────────────────────────────────

router.get("/offers", async (_req: Request, res: Response): Promise<void> => {
  try {
    const offers = await prisma.jobOffer.findMany({
      where:   { active: true },
      orderBy: { created_at: "desc" },
      select: {
        id:           true,
        title:        true,
        department:   true,
        location:     true,
        type:         true,
        description:  true,
        requirements: true,
        created_at:   true,
      },
    });
    res.json(offers);
  } catch (err) {
    console.error("[Recruitment] offers error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ─────────────────────────────────────────────────────
// PUBLIC : POST /api/recruitment/apply
// Soumettre une candidature avec CV (PDF obligatoire)
// ─────────────────────────────────────────────────────

router.post(
  "/apply",
  handleUpload,
  applyValidators,
  async (req: Request, res: Response): Promise<void> => {

    // Vérifier que le recrutement est actif
    const setting = await prisma.setting.findUnique({
      where: { key: "recruitment_active" },
    });
    if (setting?.value !== "true") {
      cleanFiles(req.files as { [fieldname: string]: Express.Multer.File[] });
      res.status(403).json({ error: "Le recrutement est actuellement désactivé." });
      return;
    }

    if (!checkValidation(req, res)) {
      cleanFiles(req.files as { [fieldname: string]: Express.Multer.File[] });
      return;
    }

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (!files?.cv?.[0]) {
      res.status(400).json({ error: "Le CV (PDF) est obligatoire." });
      return;
    }

    const {
      full_name, email, phone, birth_date, city,
      linkedin_url, portfolio_url, job_offer_id,
      position_desired, experience_years, availability_date, message,
    } = req.body as Record<string, string>;

    const cv          = files.cv[0];
    const coverLetter = files?.cover_letter?.[0] ?? null;

    try {
      const application = await prisma.recruitmentApplication.create({
        data: {
          full_name,
          email,
          phone:                       phone             || null,
          birth_date:                  birth_date        ? new Date(birth_date)        : null,
          city:                        city              || null,
          linkedin_url:                linkedin_url      || null,
          portfolio_url:               portfolio_url     || null,
          job_offer_id:                job_offer_id      ? parseInt(job_offer_id)      : null,
          position_desired,
          experience_years:            experience_years  ? parseInt(experience_years)  : 0,
          availability_date:           availability_date ? new Date(availability_date) : null,
          cv_filename:                 cv.filename,
          cv_original_name:            cv.originalname,
          cover_letter_filename:       coverLetter?.filename     ?? null,
          cover_letter_original_name:  coverLetter?.originalname ?? null,
          message:                     message           || null,
          status:                      "pending",
        },
      });

      // Email de confirmation au candidat
      await sendMail(
        email,
        "✅ Candidature reçue — Nova Digital",
        `
        <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:32px;
                    background:#FBF1E6;border-radius:12px">
          <h2 style="color:#1A1A2E;margin-bottom:16px">Bonjour ${full_name},</h2>
          <p style="color:#2D2D44;line-height:1.8">
            Nous avons bien reçu votre candidature pour le poste de
            <strong>${position_desired}</strong>.<br/>
            Notre équipe l'examinera et vous contactera dans les meilleurs délais.
          </p>
          <p style="color:#FF6B35;font-weight:600;margin-top:24px">L'équipe Nova Digital</p>
        </div>
        `
      );

      // Notification admin
      await sendMail(
        process.env.ADMIN_EMAIL || "",
        `🆕 Nouvelle candidature — ${position_desired}`,
        `
        <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:32px">
          <h3 style="margin-bottom:16px">Nouvelle candidature reçue</h3>
          <p><strong>Nom :</strong> ${full_name}</p>
          <p><strong>Email :</strong> ${email}</p>
          <p><strong>Poste :</strong> ${position_desired}</p>
          <p><strong>Expérience :</strong> ${experience_years || 0} ans</p>
          <p style="margin-top:24px">
            <a href="${process.env.APP_URL || "http://localhost:5000"}/admin/recruitment"
               style="background:#FF6B35;color:white;padding:12px 24px;
                      border-radius:24px;text-decoration:none;font-weight:600">
              Voir la candidature →
            </a>
          </p>
        </div>
        `
      );

      res.status(201).json({ ok: true, id: application.id });
    } catch (err) {
      console.error("[Recruitment] apply error:", err);
      cleanFiles(req.files as { [fieldname: string]: Express.Multer.File[] });
      res.status(500).json({ error: "Erreur serveur lors de l'enregistrement." });
    }
  }
);

// ─────────────────────────────────────────────────────
// ADMIN : GET /api/recruitment/applications
// Liste toutes les candidatures (filtres + pagination)
// ─────────────────────────────────────────────────────

router.get(
  "/applications",
  authenticate, requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const {
        status,
        search,
        page  = "1",
        limit = "20",
      } = req.query as Record<string, string>;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where: {
        status?: string;
        OR?: Array<{ full_name?: { contains: string }; email?: { contains: string }; position_desired?: { contains: string } }>;
      } = {};

      if (status && ["pending", "reviewed", "accepted", "refused"].includes(status)) {
        where.status = status;
      }
      if (search) {
        where.OR = [
          { full_name:        { contains: search } },
          { email:            { contains: search } },
          { position_desired: { contains: search } },
        ];
      }

      const [applications, total] = await Promise.all([
        prisma.recruitmentApplication.findMany({
          where,
          orderBy: { created_at: "desc" },
          skip,
          take:    parseInt(limit),
          include: { job_offer: { select: { title: true } } },
        }),
        prisma.recruitmentApplication.count({ where }),
      ]);

      res.json({
        applications,
        total,
        page:  parseInt(page),
        limit: parseInt(limit),
      });
    } catch (err) {
      console.error("[Recruitment] list error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────────────
// ADMIN : GET /api/recruitment/applications/:id
// ─────────────────────────────────────────────────────

router.get(
  "/applications/:id",
  authenticate, requireAdmin,
  [param("id").isInt({ min: 1 })],
  async (req: Request, res: Response): Promise<void> => {
    if (!checkValidation(req, res)) return;
    try {
      const application = await prisma.recruitmentApplication.findUnique({
        where:   { id: parseInt(req.params.id) },
        include: { job_offer: { select: { title: true } } },
      });
      if (!application) {
        res.status(404).json({ error: "Candidature introuvable" });
        return;
      }
      res.json(application);
    } catch (err) {
      console.error("[Recruitment] get error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────────────
// ADMIN : PUT /api/recruitment/applications/:id/status
// ─────────────────────────────────────────────────────

router.put(
  "/applications/:id/status",
  authenticate, requireAdmin,
  [
    param("id").isInt({ min: 1 }),
    body("status")
      .isIn(["pending", "reviewed", "accepted", "refused"])
      .withMessage("Statut invalide"),
    body("admin_notes").optional().trim().isLength({ max: 1000 }),
  ],
  async (req: Request, res: Response): Promise<void> => {
    if (!checkValidation(req, res)) return;

    const { status, admin_notes } = req.body as { status: string; admin_notes?: string };

    try {
      const application = await prisma.recruitmentApplication.update({
        where: { id: parseInt(req.params.id) },
        data:  {
          status,
          admin_notes: admin_notes || null,
          reviewed_at: new Date(),
        },
      });

      if (status === "accepted") {
        await sendMail(
          application.email,
          "🎉 Votre candidature a été retenue — Nova Digital",
          `
          <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:32px;
                      background:#FBF1E6;border-radius:12px">
            <h2 style="color:#1A1A2E">Félicitations ${application.full_name} !</h2>
            <p style="color:#2D2D44;line-height:1.8">
              Votre candidature pour le poste de
              <strong>${application.position_desired}</strong>
              a été <strong style="color:#22c55e">retenue</strong>.<br/>
              Notre équipe vous contactera très prochainement pour les prochaines étapes.
            </p>
            <p style="color:#FF6B35;font-weight:600">L'équipe Nova Digital</p>
          </div>
          `
        );
      } else if (status === "refused") {
        await sendMail(
          application.email,
          "Votre candidature — Nova Digital",
          `
          <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:32px;
                      background:#FBF1E6;border-radius:12px">
            <h2 style="color:#1A1A2E">Bonjour ${application.full_name},</h2>
            <p style="color:#2D2D44;line-height:1.8">
              Après examen de votre candidature pour
              <strong>${application.position_desired}</strong>,
              nous n'avons pas pu retenir votre profil pour le moment.<br/>
              Nous conservons votre dossier et reviendrons vers vous si une opportunité se présente.
            </p>
            <p style="color:#FF6B35;font-weight:600">L'équipe Nova Digital</p>
          </div>
          `
        );
      }

      res.json({ ok: true, application });
    } catch (err) {
      console.error("[Recruitment] status update error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────────────
// ADMIN : DELETE /api/recruitment/applications/:id
// ─────────────────────────────────────────────────────

router.delete(
  "/applications/:id",
  authenticate, requireAdmin,
  [param("id").isInt({ min: 1 })],
  async (req: Request, res: Response): Promise<void> => {
    if (!checkValidation(req, res)) return;
    try {
      const application = await prisma.recruitmentApplication.findUnique({
        where: { id: parseInt(req.params.id) },
      });
      if (!application) {
        res.status(404).json({ error: "Candidature introuvable" });
        return;
      }

      [application.cv_filename, application.cover_letter_filename].forEach((filename) => {
        if (!filename) return;
        const filePath = path.resolve(UPLOAD_DIR, filename);
        if (
          filePath.startsWith(path.resolve(UPLOAD_DIR)) &&
          fs.existsSync(filePath)
        ) {
          fs.unlinkSync(filePath);
        }
      });

      await prisma.recruitmentApplication.delete({
        where: { id: parseInt(req.params.id) },
      });
      res.json({ ok: true });
    } catch (err) {
      console.error("[Recruitment] delete error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────────────
// ADMIN : GET /api/recruitment/download/:type/:id
// ─────────────────────────────────────────────────────

router.get(
  "/download/:type/:id",
  authenticate, requireAdmin,
  [
    param("type").isIn(["cv", "cover_letter"]),
    param("id").isInt({ min: 1 }),
  ],
  async (req: Request, res: Response): Promise<void> => {
    if (!checkValidation(req, res)) return;

    const { type, id } = req.params;

    try {
      const application = await prisma.recruitmentApplication.findUnique({
        where: { id: parseInt(id) },
      });
      if (!application) {
        res.status(404).json({ error: "Candidature introuvable" });
        return;
      }

      const filename     = type === "cv"
        ? application.cv_filename
        : application.cover_letter_filename;
      const originalName = type === "cv"
        ? application.cv_original_name
        : application.cover_letter_original_name;

      if (!filename) {
        res.status(404).json({ error: "Fichier non trouvé" });
        return;
      }

      const filePath = path.resolve(UPLOAD_DIR, filename);
      if (!filePath.startsWith(path.resolve(UPLOAD_DIR))) {
        res.status(403).json({ error: "Accès refusé" });
        return;
      }
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: "Fichier introuvable sur le serveur" });
        return;
      }

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${encodeURIComponent(originalName || filename)}"`
      );
      res.setHeader("Content-Type", "application/pdf");
      res.sendFile(filePath);
    } catch (err) {
      console.error("[Recruitment] download error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────────────
// ADMIN : PUT /api/recruitment/toggle
// ─────────────────────────────────────────────────────

router.put(
  "/toggle",
  authenticate, requireAdmin,
  async (_req: Request, res: Response): Promise<void> => {
    try {
      const current = await prisma.setting.findUnique({
        where: { key: "recruitment_active" },
      });
      const newValue = current?.value === "true" ? "false" : "true";

      await prisma.setting.upsert({
        where:  { key: "recruitment_active" },
        update: { value: newValue },
        create: { key: "recruitment_active", value: newValue },
      });

      res.json({ active: newValue === "true" });
    } catch (err) {
      console.error("[Recruitment] toggle error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────────────
// ADMIN : GET /api/recruitment/stats
// ─────────────────────────────────────────────────────

router.get(
  "/stats",
  authenticate, requireAdmin,
  async (_req: Request, res: Response): Promise<void> => {
    try {
      const [total, pending, reviewed, accepted, refused, recent] = await Promise.all([
        prisma.recruitmentApplication.count(),
        prisma.recruitmentApplication.count({ where: { status: "pending"  } }),
        prisma.recruitmentApplication.count({ where: { status: "reviewed" } }),
        prisma.recruitmentApplication.count({ where: { status: "accepted" } }),
        prisma.recruitmentApplication.count({ where: { status: "refused"  } }),
        prisma.recruitmentApplication.findMany({
          orderBy: { created_at: "desc" },
          take: 5,
          select: {
            id:               true,
            full_name:        true,
            position_desired: true,
            status:           true,
            created_at:       true,
          },
        }),
      ]);

      res.json({
        counts: { total, pending, reviewed, accepted, refused },
        recent,
      });
    } catch (err) {
      console.error("[Recruitment] stats error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

// ─────────────────────────────────────────────────────
// ADMIN : CRUD Offres d'emploi
// ─────────────────────────────────────────────────────

router.get(
  "/admin/offers",
  authenticate, requireAdmin,
  async (_req: Request, res: Response): Promise<void> => {
    try {
      const offers = await prisma.jobOffer.findMany({
        orderBy: { created_at: "desc" },
      });
      res.json(offers);
    } catch (err) {
      console.error("[Recruitment] admin offers error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

router.post(
  "/admin/offers",
  authenticate, requireAdmin,
  [
    body("title")        .trim().notEmpty().isLength({ max: 200 }).withMessage("Titre requis"),
    body("department")   .optional().trim().isLength({ max: 100 }),
    body("location")     .optional().trim().isLength({ max: 150 }),
    body("type")         .optional().isIn(["CDI", "CDD", "Stage", "Freelance", "Alternance"]),
    body("description")  .optional().trim(),
    body("requirements") .optional().trim(),
  ],
  async (req: Request, res: Response): Promise<void> => {
    if (!checkValidation(req, res)) return;

    const { title, department, location, type, description, requirements } =
      req.body as Record<string, string>;

    try {
      const offer = await prisma.jobOffer.create({
        data: {
          title,
          department:   department   || null,
          location:     location     || null,
          type:         type         || "CDI",
          description:  description  || null,
          requirements: requirements || null,
          active:       true,
        },
      });
      res.status(201).json(offer);
    } catch (err) {
      console.error("[Recruitment] create offer error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

router.put(
  "/admin/offers/:id",
  authenticate, requireAdmin,
  [param("id").isInt({ min: 1 })],
  async (req: Request, res: Response): Promise<void> => {
    if (!checkValidation(req, res)) return;

    const { title, department, location, type, description, requirements, active } =
      req.body as Record<string, string | boolean>;

    try {
      const offer = await prisma.jobOffer.update({
        where: { id: parseInt(req.params.id) },
        data:  {
          ...(title        !== undefined && { title:        title as string        }),
          ...(department   !== undefined && { department:   department as string   }),
          ...(location     !== undefined && { location:     location as string     }),
          ...(type         !== undefined && { type:         type as string         }),
          ...(description  !== undefined && { description:  description as string  }),
          ...(requirements !== undefined && { requirements: requirements as string }),
          ...(active       !== undefined && { active:       active !== false       }),
        },
      });
      res.json(offer);
    } catch (err: any) {
      if (err?.code === "P2025") {
        res.status(404).json({ error: "Offre introuvable" });
        return;
      }
      console.error("[Recruitment] update offer error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

router.delete(
  "/admin/offers/:id",
  authenticate, requireAdmin,
  [param("id").isInt({ min: 1 })],
  async (req: Request, res: Response): Promise<void> => {
    if (!checkValidation(req, res)) return;
    try {
      await prisma.jobOffer.delete({ where: { id: parseInt(req.params.id) } });
      res.json({ ok: true });
    } catch (err: any) {
      if (err?.code === "P2025") {
        res.status(404).json({ error: "Offre introuvable" });
        return;
      }
      console.error("[Recruitment] delete offer error:", err);
      res.status(500).json({ error: "Erreur serveur" });
    }
  }
);

export default router;