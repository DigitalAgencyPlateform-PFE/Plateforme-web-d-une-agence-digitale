import { Router } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

router.get("/", async (_req, res) =>
  res.json(await prisma.blogPost.findMany({ where: { published: true }, orderBy: { published_at: "desc" } }))
);
router.get("/:slug", async (req, res) => {
  const p = await prisma.blogPost.findUnique({ where: { slug: req.params.slug } });
  if (!p) return res.status(404).json({ error: "Not found" });
  res.json(p);
});
router.post("/", authenticate, requireAdmin, async (req, res) => res.json(await prisma.blogPost.create({ data: req.body })));
router.put("/:id", authenticate, requireAdmin, async (req, res) =>
  res.json(await prisma.blogPost.update({ where: { id: Number(req.params.id) }, data: req.body }))
);
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  await prisma.blogPost.delete({ where: { id: Number(req.params.id) } });
  res.json({ ok: true });
});

export default router;
