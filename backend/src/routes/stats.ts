import { Router } from "express";
import { prisma } from "../utils/prisma";
import { authenticate, requireAdmin } from "../middleware/auth";

const router = Router();

router.post("/visit", async (req, res) => {
  const { path, referrer } = req.body;
  await prisma.pageVisit.create({
    data: {
      path,
      referrer,
      ip: req.ip,
      user_agent: req.headers["user-agent"]?.substring(0, 500),
    },
  });
  res.json({ ok: true });
});

router.get("/dashboard", authenticate, requireAdmin, async (_req, res) => {
  const [
    totalVisits,
    totalQuotes,
    totalAppointments,
    totalContacts,
    totalSubscribers,
    quotesAccepted,
    visitsByDay,
    topPages,
  ] = await Promise.all([
    prisma.pageVisit.count(),
    prisma.quote.count(),
    prisma.appointment.count(),
    prisma.contactMessage.count(),
    prisma.newsletterSubscriber.count(),
    prisma.quote.count({ where: { status: "accepted" } }),
    prisma.$queryRawUnsafe<any[]>(
      `SELECT DATE(visited_at) as day, COUNT(*) as visits
       FROM page_visits
       WHERE visited_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
       GROUP BY day ORDER BY day ASC`
    ),
    prisma.$queryRawUnsafe<any[]>(
      `SELECT path, COUNT(*) as visits FROM page_visits
       GROUP BY path ORDER BY visits DESC LIMIT 5`
    ),
  ]);

  const conversionRate = totalVisits > 0 ? ((totalQuotes / totalVisits) * 100).toFixed(2) : "0";

  res.json({
    totalVisits,
    totalQuotes,
    totalAppointments,
    totalContacts,
    totalSubscribers,
    quotesAccepted,
    conversionRate: Number(conversionRate),
    visitsByDay: visitsByDay.map((v) => ({
      day: v.day,
      visits: Number(v.visits),
    })),
    topPages: topPages.map((p) => ({ path: p.path, visits: Number(p.visits) })),
  });
});

export default router;
