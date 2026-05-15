import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import path from "path";
import rateLimit from "express-rate-limit";

import authRoutes from "./routes/auth";
import serviceRoutes from "./routes/services";
import portfolioRoutes from "./routes/portfolio";
import blogRoutes from "./routes/blog";
import faqRoutes from "./routes/faqs";
import teamRoutes from "./routes/team";
import testimonialRoutes from "./routes/testimonials";
import quoteRoutes from "./routes/quotes";
import appointmentRoutes from "./routes/appointments";
import contactRoutes from "./routes/contact";
import newsletterRoutes from "./routes/newsletter";
import statsRoutes from "./routes/stats";
import chatRoutes from "./routes/chat";
import searchRoutes from "./routes/search";
import serviceQuestionRoutes from "./routes/serviceQuestions";
import recruitmentRoutes from "./routes/recruitment";
import profileRoutes from "./routes/profile";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ─────────────────────────────────────────────────────
// Sécurité & CORS
// ─────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: process.env.CLIENT_URL || process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

// ─────────────────────────────────────────────────────
// Parsing
// ─────────────────────────────────────────────────────
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// ─────────────────────────────────────────────────────
// FIX CRITIQUE : Servir les fichiers uploadés en statique
// Utilise process.cwd() pour un chemin absolu fiable.
// Sans ça, les URLs /uploads/avatars/xxx.webp retournent 404
// ─────────────────────────────────────────────────────
app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "uploads"), {
    maxAge: "1d",       // cache 1 jour côté navigateur
    etag: true,         // support ETag pour cache validation
    lastModified: true, // support Last-Modified
  })
);

// ─────────────────────────────────────────────────────
// Rate Limiting
// ─────────────────────────────────────────────────────
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
app.use("/api", limiter);

// ─────────────────────────────────────────────────────
// Routes API
// ─────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/portfolio", portfolioRoutes);
app.use("/api/blog", blogRoutes);
app.use("/api/faqs", faqRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/testimonials", testimonialRoutes);
app.use("/api/quotes", quoteRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/questions", serviceQuestionRoutes);
app.use("/api/recruitment", recruitmentRoutes);
app.use("/api/profile", profileRoutes);

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// ─────────────────────────────────────────────────────
// Gestionnaire d'erreurs global
// ─────────────────────────────────────────────────────
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

app.listen(PORT, () =>
  console.log(`Nova Digital sur : http://localhost:${PORT}`)
);

export default app;