import { Router } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

router.get("/", async (_req, res) => res.json(await prisma.portfolio.findMany({ orderBy: { created_at: "desc" } })));
router.get("/:slug", async (req, res) => {
  const p = await prisma.portfolio.findUnique({ where: { slug: req.params.slug } });
  if (!p) return res.status(404).json({ error: "Not found" });
  res.json(p);
});
router.post("/", authenticate, requireAdmin, async (req, res) => res.json(await prisma.portfolio.create({ data: req.body })));
router.put("/:id", authenticate, requireAdmin, async (req, res) =>
  res.json(await prisma.portfolio.update({ where: { id: Number(req.params.id) }, data: req.body }))
);
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  await prisma.portfolio.delete({ where: { id: Number(req.params.id) } });
  res.json({ ok: true });
});

export default router;
